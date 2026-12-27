const express = require("express");
const {
  createTrip,
  getMyTrips,
  getTrip,
  updateTrip,
  setVisited,
  updateGuideNotes,
  deleteTrip
} = require("../controllers/tripController");

const {
  loadTrip,
  requireSpace,
  addPhoto,
  importTripPhoto,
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
const { photoLimiter, uploadLimiter } = require("../middleware/rateLimiters");
const { upload, requireImage } = require("../middleware/uploadMiddleware");
const {
  createTripSchema,
  updateTripSchema,
  idParamSchema,
  visitedSchema,
  guideNotesSchema,
  photoParamsSchema,
  photoFieldsSchema,
  importTripPhotoSchema,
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

router.patch(
  "/:id/visited",
  protect,
  validate({ params: idParamSchema, body: visitedSchema }),
  setVisited
);
router.patch(
  "/:id/guide",
  protect,
  validate({ params: idParamSchema, body: guideNotesSchema }),
  updateGuideNotes
);

router.post(
  "/:id/photos",
  protect,
  validate({ params: idParamSchema }),
  uploadLimiter,
  loadTrip,
  requireSpace,
  upload.single("image"),
  requireImage,
  validate({ body: photoFieldsSchema }),
  addPhoto
);
router.post(
  "/:id/photos/import",
  protect,
  validate({ params: idParamSchema, body: importTripPhotoSchema }),
  photoLimiter,
  loadTrip,
  requireSpace,
  importTripPhoto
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
