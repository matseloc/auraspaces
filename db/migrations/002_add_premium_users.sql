BEGIN;

ALTER TABLE users
    ADD COLUMN is_premium boolean NOT NULL DEFAULT false,
    ADD COLUMN premium_since timestamptz,
    ADD COLUMN stripe_customer_id text,
    ADD COLUMN stripe_checkout_session_id text,
    ADD COLUMN stripe_subscription_id text;

CREATE UNIQUE INDEX idx_users_stripe_customer_id
    ON users (stripe_customer_id)
    WHERE stripe_customer_id IS NOT NULL;

CREATE INDEX idx_users_premium_status
    ON users (is_premium, premium_since DESC)
    WHERE is_premium = true;

COMMIT;
