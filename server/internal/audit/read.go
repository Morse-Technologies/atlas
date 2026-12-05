package audit

import (
	"context"
	"fmt"
	"math"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/google/uuid"
	"github.com/morse/atlas/server/internal/audit/auditdb"
	"github.com/morse/atlas/server/internal/platform/db"
)

// verifyBatch is how many events Verify reads at a time, so a long log never sits in memory at once.
const verifyBatch = 1000

// Service reads, checks and exports the log of one tenant at a time.
type Service struct {
	DB  *db.DB
	Now func() time.Time // nil: the real clock
}

func (s *Service) now() time.Time {
	if s.Now == nil {
		return time.Now()
	}
	return s.Now()
}

// Page selects events older than Before (0: from the newest). Size is the page size.
type Page struct {
	Before int64
	Size   int32
}

// Verification is the result of walking the chain.
type Verification struct {
	OK       bool
	Checked  int64
	BrokenAt *int64 // id of the first event whose link or hash does not match
}

// List returns one page, newest first, and the cursor of the next page (0: there is none).
func (s *Service) List(ctx context.Context, tenant uuid.UUID, page Page) ([]Event, int64, error) {
	var events []Event
	err := s.DB.InTenantTx(ctx, tenant, func(tx pgx.Tx) error {
		before := page.Before
		if before == 0 {
			before = math.MaxInt64
		}
		rows, err := auditdb.New(tx).ListEventsNewestFirst(ctx, auditdb.ListEventsNewestFirstParams{Before: before, PageSize: page.Size + 1})
		for _, r := range rows {
			events = append(events, fromRow(r))
		}
		return err
	})
	if err != nil {
		return nil, 0, fmt.Errorf("audit: list: %w", err)
	}
	if int32(len(events)) <= page.Size {
		return events, 0, nil
	}
	return events[:page.Size], events[page.Size-1].ID, nil
}

// Verify walks the whole chain from the first event and reports where it first breaks.
func (s *Service) Verify(ctx context.Context, tenant uuid.UUID) (Verification, error) {
	result := Verification{OK: true}
	err := s.DB.InTenantTx(ctx, tenant, func(tx pgx.Tx) error {
		var walkErr error
		result, walkErr = walk(ctx, auditdb.New(tx))
		return walkErr
	})
	return result, err
}

func walk(ctx context.Context, q *auditdb.Queries) (Verification, error) {
	at := chainPosition{hash: GenesisHash}
	for {
		rows, err := q.ListEventsOldestFirst(ctx, auditdb.ListEventsOldestFirstParams{After: at.id, PageSize: verifyBatch})
		if err != nil {
			return at.verification(nil), fmt.Errorf("audit: verify: %w", err)
		}
		brokenAt := at.follow(rows)
		if brokenAt != nil || len(rows) < verifyBatch {
			return at.verification(brokenAt), nil
		}
	}
}

// chainPosition is how far the chain has been checked: the last good event and how many were good.
type chainPosition struct {
	hash    string
	id      int64
	checked int64
}

// follow advances along rows and stops at the first event whose link or hash does not match, returning its id.
func (p *chainPosition) follow(rows []auditdb.AuditEvent) (brokenAt *int64) {
	for _, r := range rows {
		e := fromRow(r)
		if !linkIsValid(p.hash, e) {
			return &e.ID
		}
		p.hash, p.id = e.Hash, e.ID
		p.checked++
	}
	return nil
}

func (p *chainPosition) verification(brokenAt *int64) Verification {
	return Verification{OK: brokenAt == nil, Checked: p.checked, BrokenAt: brokenAt}
}
