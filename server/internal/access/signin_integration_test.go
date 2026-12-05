//go:build integration

package access_test

import (
	"errors"
	"testing"
	"time"

	"github.com/morse/atlas/server/internal/access"
	"github.com/morse/atlas/server/internal/platform/errs"
)

func TestASignInChallengeOpensOneSessionOnly(t *testing.T) {
	f := newFixture(t)
	f.setup()
	admin, _ := f.svc.Authenticate(f.ctx, f.signIn().Token)
	creds := f.createViewer(admin)
	challenge, err := f.svc.Login(f.ctx, "bea@acme.test", creds.Password)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.Verify(f.ctx, challenge.ID, ""); err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.Verify(f.ctx, challenge.ID, ""); !errors.Is(err, errs.ErrUnauthenticated) {
		t.Fatalf("second use of a challenge = %v, want ErrUnauthenticated", err)
	}
}

func TestARoleThatNeedsASecondFactorIsRefusedWithoutOne(t *testing.T) {
	f := newFixture(t)
	f.setup()
	admin, _ := f.svc.Authenticate(f.ctx, f.signIn().Token)
	bea := f.addViewer(admin, "Bea", "bea@acme.test")
	promote := access.RoleChange{UserID: bea.UserID, Roles: []access.Role{access.RoleAdmin}}
	if _, err := f.svc.UpdateRoles(f.ctx, admin, promote); !errors.Is(err, errs.ErrInvalid) {
		t.Fatalf("promoting without a second factor = %v, want ErrInvalid", err)
	}
	if _, err := f.svc.ResetTOTP(f.ctx, by(admin), bea.UserID); err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.UpdateRoles(f.ctx, admin, promote); err != nil {
		t.Fatalf("promoting with a second factor: %v", err)
	}
}

func TestTryingALockedAccountDoesNotLengthenTheLock(t *testing.T) {
	f := newFixture(t)
	f.setup()
	guess := func() { _, _ = f.svc.Login(f.ctx, "ada@acme.test", "wrong-password-here") }
	for range 5 {
		guess()
	}
	f.now = f.now.Add(10 * time.Minute)
	guess()
	f.now = f.now.Add(6 * time.Minute)
	guess() // one mistake after the lock ended must not lock again
	if _, err := f.svc.Login(f.ctx, "ada@acme.test", adminPassword); err != nil {
		t.Fatalf("sixteen minutes after the lock: %v", err)
	}
}
