const express = require("express");

const { query } = require("../db");
const { isUuid, requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/designs/:id", requireAuth, async (req, res, next) => {
  const designId = req.params.id;

  if (!isUuid(designId)) {
    res.status(400).json({
      error: {
        code: "INVALID_DESIGN_ID",
        message: "Design id must be a valid UUID",
      },
    });
    return;
  }

  try {
    const result = await query(
      `
        SELECT json_build_object(
          'id', rd.id,
          'userId', rd.user_id,
          'roomType', rd.room_type,
          'designStyle', rd.design_style,
          'originalImageUrl', rd.original_image_url,
          'generatedImageUrl', rd.generated_image_url,
          'prompt', rd.prompt,
          'createdAt', rd.created_at,
          'updatedAt', rd.updated_at,
          'detectedItems', COALESCE(items.detected_items, '[]'::json)
        ) AS design
        FROM room_designs rd
        LEFT JOIN LATERAL (
          SELECT json_agg(
            json_build_object(
              'id', di.id,
              'itemLabel', di.item_label,
              'confidenceScore', di.confidence_score,
              'coordinates', json_build_object(
                'x', di.x_coordinate,
                'y', di.y_coordinate,
                'width', di.width,
                'height', di.height
              ),
              'xCoordinate', di.x_coordinate,
              'yCoordinate', di.y_coordinate,
              'width', di.width,
              'height', di.height,
              'createdAt', di.created_at,
              'updatedAt', di.updated_at,
              'product', CASE
                WHEN p.id IS NULL THEN NULL
                ELSE json_build_object(
                  'id', p.id,
                  'merchantName', p.merchant_name,
                  'merchantProductId', p.merchant_product_id,
                  'productName', p.product_name,
                  'description', p.description,
                  'category', p.category,
                  'imageUrl', p.image_url,
                  'productUrl', p.product_url,
                  'affiliateUrl', p.affiliate_url,
                  'currencyCode', p.currency_code,
                  'priceAmount', p.price_amount,
                  'clickCount', p.click_count,
                  'isExactMatch', p.is_exact_match,
                  'isActive', p.is_active
                )
              END
            )
            ORDER BY di.created_at ASC, di.id ASC
          ) AS detected_items
          FROM detected_items di
          LEFT JOIN products p ON p.id = di.matched_product_id
          WHERE di.room_design_id = rd.id
        ) items ON true
        WHERE rd.id = $1
          AND rd.user_id = $2
        LIMIT 1
      `,
      [designId, req.user.id]
    );

    if (result.rowCount === 0) {
      res.status(404).json({
        error: {
          code: "DESIGN_NOT_FOUND",
          message: "Design was not found for the authenticated user",
        },
      });
      return;
    }

    res.status(200).json({
      data: result.rows[0].design,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
