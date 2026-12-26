const mongoose = require("mongoose");
const { EXPENSE_CATEGORIES } = require("../utils/constants");

// Amounts are in the trip's currency.
const expenseSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", required: true, index: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    // Ids from the trip's members. Without a payer, the expense is not shared.
    paidBy: { type: mongoose.Schema.Types.ObjectId, default: null },
    splitBetween: [mongoose.Schema.Types.ObjectId],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
