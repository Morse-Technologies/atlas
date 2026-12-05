//go:build integration

package access_test

import (
	"errors"
	"strings"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/morse/atlas/server/internal/access"
	"github.com/morse/atlas/server/internal/platform/errs"
)

func TestPlacementBuildsAReportingLineWithoutLoops(t *testing.T) {
	f := newFixture(t)
	f.setup()
	admin, _ := f.svc.Authenticate(f.ctx, f.signIn().Token)
	bea := f.addViewer(admin, "Bea", "bea@acme.test")
	cal := f.addViewer(admin, "Cal", "cal@acme.test")
	place := func(who access.Principal, manager *uuid.UUID) (access.User, error) {
		return f.svc.UpdatePlacement(f.ctx, admin, access.Placement{UserID: who.UserID, Department: " IT ", ManagerID: manager})
	}

	placed, err := place(bea, &admin.UserID)
	if err != nil || placed.Department != "IT" || placed.ManagerID == nil || *placed.ManagerID != admin.UserID {
		t.Fatalf("placed = %+v, %v", placed, err)
	}
	if _, err := place(cal, &bea.UserID); err != nil {
		t.Fatal(err)
	}
	for name, manager := range map[string]uuid.UUID{"self": admin.UserID, "someone below": cal.UserID} {
		if _, err := place(admin, &manager); !errors.Is(err, errs.ErrInvalid) {
			t.Errorf("reporting to %s: err = %v", name, err)
		}
	}
	stranger := uuid.New()
	if _, err := place(cal, &stranger); !errors.Is(err, errs.ErrNotFound) {
		t.Errorf("unknown manager: err = %v", err)
	}

	// Deleted by SQL: DeleteUser also queues a job, which needs the queue this package's tests do not start.
	err = f.svc.DB.InTenantTx(f.ctx, admin.TenantID, func(tx pgx.Tx) error {
		_, err := tx.Exec(f.ctx, "DELETE FROM access.users WHERE id = $1", bea.UserID)
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	left, err := f.svc.GetUser(f.ctx, admin, cal.UserID)
	if err != nil || left.ManagerID != nil {
		t.Fatalf("after deleting the manager: %+v, %v", left, err)
	}
}

func TestPlacementRejectsAnOverlongDepartment(t *testing.T) {
	f := newFixture(t)
	f.setup()
	admin, _ := f.svc.Authenticate(f.ctx, f.signIn().Token)

	_, err := f.svc.UpdatePlacement(f.ctx, admin, access.Placement{UserID: admin.UserID, Department: strings.Repeat("a", 81)})

	if !errors.Is(err, errs.ErrInvalid) {
		t.Fatalf("err = %v", err)
	}
}
