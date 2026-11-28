<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Integrity rules a CHECK constraint can't express (they need CURDATE() or another table).
 * Each raises SQLSTATE 45000 with a message the app shows as a validation error.
 */
return new class extends Migration
{
    /** @var list<literal-string> */
    private array $triggers = [
        'trg_children_before_insert',
        'trg_children_before_update',
        'trg_guardians_before_insert',
        'trg_guardians_before_update',
        'trg_municipalities_before_update',
        'trg_barangays_before_update',
        'trg_puroks_before_update',
        'trg_measurements_before_insert',
        'trg_measurements_before_update',
    ];

    public function up(): void
    {
        $this->down();

        // A child must be born, and be 0-144 months old, when registered.
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_children_before_insert
            BEFORE INSERT ON children FOR EACH ROW
            BEGIN
              IF NEW.birth_date > CURDATE() THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Birth date cannot be in the future.';
              ELSEIF TIMESTAMPDIFF(MONTH, NEW.birth_date, CURDATE()) > 144 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Child must be 12 years old or younger at registration.';
              END IF;
            END
            SQL);

        // Children age out over time, so an update only re-checks the future date.
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_children_before_update
            BEFORE UPDATE ON children FOR EACH ROW
            BEGIN
              IF NEW.birth_date > CURDATE() THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Birth date cannot be in the future.';
              END IF;
            END
            SQL);

        // A new guardian's address must be an active purok.
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_guardians_before_insert
            BEFORE INSERT ON guardians FOR EACH ROW
            BEGIN
              IF EXISTS (SELECT 1 FROM puroks WHERE id = NEW.purok_id AND deleted_at IS NOT NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Purok is archived. Choose an active purok.';
              END IF;
            END
            SQL);

        // Archive guard: a guardian stays active while any of their children is active.
        // Moving to (or restoring onto) an archived purok is refused, like on insert.
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_guardians_before_update
            BEFORE UPDATE ON guardians FOR EACH ROW
            BEGIN
              IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
                 AND EXISTS (SELECT 1 FROM children WHERE guardian_id = NEW.id AND deleted_at IS NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Guardian has active children and cannot be archived.';
              ELSEIF NEW.deleted_at IS NULL
                 AND (NEW.purok_id <> OLD.purok_id OR OLD.deleted_at IS NOT NULL)
                 AND EXISTS (SELECT 1 FROM puroks WHERE id = NEW.purok_id AND deleted_at IS NOT NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Purok is archived. Choose an active purok.';
              END IF;
            END
            SQL);

        // Archive guard: a municipality stays active while any of its barangays is active.
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_municipalities_before_update
            BEFORE UPDATE ON municipalities FOR EACH ROW
            BEGIN
              IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
                 AND EXISTS (SELECT 1 FROM barangays WHERE municipality_id = NEW.id AND deleted_at IS NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Municipality has active barangays and cannot be archived.';
              END IF;
            END
            SQL);

        // Archive guard: a purok stays active while active guardians live there.
        // An active purok must sit in an active barangay (restore the barangay first).
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_puroks_before_update
            BEFORE UPDATE ON puroks FOR EACH ROW
            BEGIN
              IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
                 AND EXISTS (SELECT 1 FROM guardians WHERE purok_id = NEW.id AND deleted_at IS NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Purok has active guardians and cannot be archived.';
              ELSEIF NEW.deleted_at IS NULL
                 AND (OLD.deleted_at IS NOT NULL OR NEW.barangay_id <> OLD.barangay_id)
                 AND EXISTS (SELECT 1 FROM barangays WHERE id = NEW.barangay_id AND deleted_at IS NOT NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Barangay is archived. Restore the barangay first.';
              END IF;
            END
            SQL);

        // Archive guard: a barangay stays active while active guardians or active users belong to it,
        // or active guardians live in one of its puroks. An active barangay must sit in an active
        // municipality (restore the municipality first).
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER trg_barangays_before_update
            BEFORE UPDATE ON barangays FOR EACH ROW
            BEGIN
              IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
                 AND (EXISTS (SELECT 1 FROM guardians WHERE barangay_id = NEW.id AND deleted_at IS NULL)
                   OR EXISTS (SELECT 1 FROM users WHERE barangay_id = NEW.id AND is_active = 1)
                   OR EXISTS (SELECT 1 FROM guardians g JOIN puroks p ON p.id = g.purok_id
                               WHERE p.barangay_id = NEW.id AND g.deleted_at IS NULL)) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Barangay is in use by active guardians or users and cannot be archived.';
              ELSEIF NEW.deleted_at IS NULL
                 AND (OLD.deleted_at IS NOT NULL OR NEW.municipality_id <> OLD.municipality_id)
                 AND EXISTS (SELECT 1 FROM municipalities WHERE id = NEW.municipality_id AND deleted_at IS NOT NULL) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Municipality is archived. Restore the municipality first.';
              END IF;
            END
            SQL);

        // Same date rules on insert and update: not in the future, not before birth, age 0-144 months.
        foreach (['insert' => 'INSERT', 'update' => 'UPDATE'] as $suffix => $event) {
            DB::unprepared(<<<SQL
                CREATE TRIGGER trg_measurements_before_{$suffix}
                BEFORE {$event} ON measurements FOR EACH ROW
                BEGIN
                  DECLARE v_birth DATE;
                  SELECT birth_date INTO v_birth FROM children WHERE id = NEW.child_id;
                  IF NEW.measured_on > CURDATE() THEN
                    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be in the future.';
                  ELSEIF NEW.measured_on < v_birth THEN
                    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be before the birth date.';
                  ELSEIF TIMESTAMPDIFF(MONTH, v_birth, NEW.measured_on) > 144 THEN
                    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Child is older than 12 years on this date.';
                  END IF;
                END
                SQL);
        }
    }

    public function down(): void
    {
        foreach ($this->triggers as $trigger) {
            DB::unprepared("DROP TRIGGER IF EXISTS {$trigger}");
        }
    }
};
