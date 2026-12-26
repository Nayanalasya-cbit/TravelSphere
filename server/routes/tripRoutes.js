const express = require("express");
const {
  createTrip,
  getMyTrips,
  getTrip,
  updateTrip,
  deleteTrip
} = require("../controllers/tripController");

const {
  loadTrip,
  requireSpace,
  addPhoto,
  updateCaption,
  deletePhoto
} = require("../controllers/tripPhotoController");

const {
  getExpenses,
  addExpense,
  deleteExpense
} = require("../controllers/expenseController");

const {
  addMember,
  deleteMember,
  getBalances
} = require("../controllers/memberController");

const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { uploadLimiter } = require("../middleware/rateLimiters");
const { upload, requireImage } = require("../middleware/uploadMiddleware");
const {
  createTripSchema,
  updateTripSchema,
  idParamSchema,
  photoParamsSchema,
  captionSchema,
  expenseSchema,
  expenseParamsSchema,
  memberSchema,
  memberParamsSchema
} = require("../validation/schemas");

const router = express.Router();

router.post("/", protect, validate({ body: createTripSchema }), createTrip);
router.get("/my-trips", protect, getMyTrips);
router.get("/:id", protect, validate({ params: idParamSchema }), getTrip);
router.put(
  "/:id",
  protect,
  validate({ params: idParamSchema, body: updateTripSchema }),
  updateTrip
);
router.delete("/:id", protect, validate({ params: idParamSchema }), deleteTrip);

router.post(
  "/:id/photos",
  protect,
  validate({ params: idParamSchema }),
  uploadLimiter,
  loadTrip,
  requireSpace,
  upload.single("image"),
  requireImage,
  addPhoto
);
router.patch(
  "/:id/photos/:photoId",
  protect,
  validate({ params: photoParamsSchema, body: captionSchema }),
  loadTrip,
  updateCaption
);
router.delete(
  "/:id/photos/:photoId",
  protect,
  validate({ params: photoParamsSchema }),
  loadTrip,
  deletePhoto
);

router.get("/:id/expenses", protect, validate({ params: idParamSchema }), getExpenses);
router.post(
  "/:id/expenses",
  protect,
  validate({ params: idParamSchema, body: expenseSchema }),
  addExpense
);
router.delete(
  "/:id/expenses/:expenseId",
  protect,
  validate({ params: expenseParamsSchema }),
  deleteExpense
);

router.post(
  "/:id/members",
  protect,
  validate({ params: idParamSchema, body: memberSchema }),
  addMember
);
router.delete(
  "/:id/members/:memberId",
  protect,
  validate({ params: memberParamsSchema }),
  deleteMember
);
router.get("/:id/balances", protect, validate({ params: idParamSchema }), getBalances);

module.exports = router;
