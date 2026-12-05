package access

import (
	"context"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/morse/atlas/server/internal/access/accessdb"
	"github.com/morse/atlas/server/internal/platform/db"
	"github.com/morse/atlas/server/internal/platform/errs"
)

const maxDepartmentRunes = 80

// Placement is where an account sits in the organization: its department and who it reports to (nil: nobody).
type Placement struct {
	UserID     uuid.UUID
	Department string
	ManagerID  *uuid.UUID
}

// UpdatePlacement sets the department and manager of an account. Nobody can report to themselves, directly or
// through others.
func (s *Service) UpdatePlacement(ctx context.Context, p Principal, placement Placement) (User, error) {
	placement.Department = strings.TrimSpace(placement.Department)
	if utf8.RuneCountInString(placement.Department) > maxDepartmentRunes {
		return User{}, fmt.Errorf("department is longer than %d characters: %w", maxDepartmentRunes, errs.ErrInvalid)
	}
	err := s.DB.InTenantTx(ctx, p.TenantID, func(tx pgx.Tx) error {
		q := accessdb.New(tx)
		if err := checkManager(ctx, q, placement); err != nil {
			return err
		}
		if err := savePlacement(ctx, q, placement); err != nil {
			return err
		}
		return s.record(ctx, tx, auditChange{by: p.UserID, action: "user.placement_changed", target: placement.UserID, detail: placement.detail()})
	})
	if err != nil {
		return User{}, err
	}
	return s.GetUser(ctx, p, placement.UserID)
}

func (p Placement) detail() string {
	manager := "none"
	if p.ManagerID != nil {
		manager = userSubject(*p.ManagerID)
	}
	return "department=" + p.Department + " manager=" + manager
}

// checkManager rejects a manager of another organization or one that would close a loop. It takes a lock first,
// so two concurrent changes cannot each pass and form a loop together.
func checkManager(ctx context.Context, q *accessdb.Queries, p Placement) error {
	if p.ManagerID == nil {
		return nil
	}
	if err := q.LockReporting(ctx); err != nil {
		return fmt.Errorf("lock reporting lines: %w", err)
	}
	if _, err := q.GetUser(ctx, *p.ManagerID); err != nil {
		return fmt.Errorf("manager: %w", db.NotFoundIfNoRows(err, "user"))
	}
	loop, err := q.ReportsThrough(ctx, accessdb.ReportsThroughParams{ManagerID: *p.ManagerID, UserID: p.UserID})
	if err != nil {
		return fmt.Errorf("reporting line of the manager: %w", err)
	}
	if loop {
		return fmt.Errorf("a person cannot report to themselves, directly or through others: %w", errs.ErrInvalid)
	}
	return nil
}

func savePlacement(ctx context.Context, q *accessdb.Queries, p Placement) error {
	n, err := q.SetPlacement(ctx, accessdb.SetPlacementParams{ID: p.UserID, Department: p.Department, ManagerID: p.ManagerID})
	if err != nil {
		return fmt.Errorf("set placement: %w", err)
	}
	if n == 0 {
		return fmt.Errorf("user: %w", errs.ErrNotFound)
	}
	return nil
}
