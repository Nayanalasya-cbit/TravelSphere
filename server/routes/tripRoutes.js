const express = require("express");
const {
  createTrip,
  getMyTrips,
  updateTrip,
  deleteTrip
} = require("../controllers/tripController");

const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const {
  createTripSchema,
  updateTripSchema,
  idParamSchema
} = require("../validation/schemas");

const router = express.Router();

router.post("/", protect, validate({ body: createTripSchema }), createTrip);
router.get("/my-trips", protect, getMyTrips);
router.put(
  "/:id",
  protect,
  validate({ params: idParamSchema, body: updateTripSchema }),
  updateTrip
);
router.delete("/:id", protect, validate({ params: idParamSchema }), deleteTrip);

module.exports = router;
