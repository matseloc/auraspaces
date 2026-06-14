BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email citext NOT NULL,
    password_hash text,
    full_name text,
    avatar_url text,
    google_oauth_id text,
    apple_oauth_id text,
    email_verified_at timestamptz,
    last_login_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT users_email_unique UNIQUE (email),
    CONSTRAINT users_google_oauth_id_unique UNIQUE (google_oauth_id),
    CONSTRAINT users_apple_oauth_id_unique UNIQUE (apple_oauth_id),
    CONSTRAINT users_auth_method_required CHECK (
        password_hash IS NOT NULL
        OR google_oauth_id IS NOT NULL
        OR apple_oauth_id IS NOT NULL
    )
);

CREATE TABLE room_designs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid,
    room_type text NOT NULL,
    design_style text NOT NULL,
    original_image_url text NOT NULL,
    generated_image_url text NOT NULL,
    prompt text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT room_designs_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,
    CONSTRAINT room_designs_room_type_not_blank CHECK (btrim(room_type) <> ''),
    CONSTRAINT room_designs_design_style_not_blank CHECK (btrim(design_style) <> ''),
    CONSTRAINT room_designs_original_image_url_not_blank CHECK (btrim(original_image_url) <> ''),
    CONSTRAINT room_designs_generated_image_url_not_blank CHECK (btrim(generated_image_url) <> '')
);

CREATE TABLE products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_name text NOT NULL,
    merchant_product_id text,
    product_name text NOT NULL,
    description text,
    category text,
    image_url text,
    product_url text NOT NULL,
    affiliate_url text,
    currency_code char(3),
    price_amount numeric(12, 2),
    click_count bigint NOT NULL DEFAULT 0,
    is_exact_match boolean NOT NULL DEFAULT true,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT products_merchant_name_not_blank CHECK (btrim(merchant_name) <> ''),
    CONSTRAINT products_product_name_not_blank CHECK (btrim(product_name) <> ''),
    CONSTRAINT products_product_url_not_blank CHECK (btrim(product_url) <> ''),
    CONSTRAINT products_currency_code_uppercase CHECK (
        currency_code IS NULL OR currency_code = upper(currency_code)
    ),
    CONSTRAINT products_price_amount_non_negative CHECK (
        price_amount IS NULL OR price_amount >= 0
    ),
    CONSTRAINT products_click_count_non_negative CHECK (click_count >= 0),
    CONSTRAINT products_merchant_product_unique UNIQUE (merchant_name, merchant_product_id)
);

CREATE TABLE detected_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_design_id uuid NOT NULL,
    matched_product_id uuid,
    item_label text NOT NULL,
    confidence_score numeric(5, 4),
    x_coordinate numeric(6, 3) NOT NULL,
    y_coordinate numeric(6, 3) NOT NULL,
    width numeric(6, 3) NOT NULL,
    height numeric(6, 3) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT detected_items_room_design_id_fkey
        FOREIGN KEY (room_design_id)
        REFERENCES room_designs (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT detected_items_matched_product_id_fkey
        FOREIGN KEY (matched_product_id)
        REFERENCES products (id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,
    CONSTRAINT detected_items_item_label_not_blank CHECK (btrim(item_label) <> ''),
    CONSTRAINT detected_items_confidence_score_range CHECK (
        confidence_score IS NULL
        OR confidence_score BETWEEN 0 AND 1
    ),
    CONSTRAINT detected_items_coordinate_range CHECK (
        x_coordinate >= 0
        AND x_coordinate <= 100
        AND y_coordinate >= 0
        AND y_coordinate <= 100
        AND width > 0
        AND width <= 100
        AND height > 0
        AND height <= 100
        AND x_coordinate + width <= 100
        AND y_coordinate + height <= 100
    )
);

CREATE TABLE user_favorites (
    user_id uuid NOT NULL,
    product_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT user_favorites_pkey PRIMARY KEY (user_id, product_id),
    CONSTRAINT user_favorites_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT user_favorites_product_id_fkey
        FOREIGN KEY (product_id)
        REFERENCES products (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

CREATE INDEX idx_users_google_oauth_id
    ON users (google_oauth_id)
    WHERE google_oauth_id IS NOT NULL;

CREATE INDEX idx_users_apple_oauth_id
    ON users (apple_oauth_id)
    WHERE apple_oauth_id IS NOT NULL;

CREATE INDEX idx_room_designs_user_created_at
    ON room_designs (user_id, created_at DESC)
    WHERE user_id IS NOT NULL;

CREATE INDEX idx_room_designs_room_type_style
    ON room_designs (room_type, design_style);

CREATE INDEX idx_detected_items_room_design
    ON detected_items (room_design_id, created_at);

CREATE INDEX idx_detected_items_matched_product
    ON detected_items (matched_product_id)
    WHERE matched_product_id IS NOT NULL;

CREATE INDEX idx_detected_items_label
    ON detected_items (item_label);

CREATE INDEX idx_products_active_category_exact
    ON products (category, is_exact_match, click_count DESC)
    WHERE is_active = true;

CREATE INDEX idx_products_merchant
    ON products (merchant_name);

CREATE INDEX idx_products_click_count
    ON products (click_count DESC)
    WHERE is_active = true;

CREATE INDEX idx_user_favorites_product_created_at
    ON user_favorites (product_id, created_at DESC);

CREATE INDEX idx_user_favorites_user_created_at
    ON user_favorites (user_id, created_at DESC);

CREATE TRIGGER trg_users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_room_designs_set_updated_at
    BEFORE UPDATE ON room_designs
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_products_set_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_detected_items_set_updated_at
    BEFORE UPDATE ON detected_items
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

COMMIT;
