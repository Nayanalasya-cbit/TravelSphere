const Expense = require("../models/Expense");
const ApiError = require("../utils/ApiError");
const { findOwnedTrip } = require("./tripController");

const getExpenses = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);

  res.status(200).json(await Expense.find({ tripId: trip._id }));
};

const addExpense = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  const { title, amount, category, paidBy, splitBetween } = req.body;

  const people = paidBy ? [paidBy, ...splitBetween] : [];
  if (!people.every((id) => trip.members.id(id))) {
    throw new ApiError(400, "Choose people who are on this trip");
  }

  const expense = await Expense.create({
    tripId: trip._id,
    title,
    amount,
    category,
    paidBy,
    splitBetween,
  });
  res.status(201).json(expense);
};

const deleteExpense = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  const { deletedCount } = await Expense.deleteOne({ _id: req.params.expenseId, tripId: trip._id });
  if (deletedCount === 0) throw new ApiError(404, "Expense not found");

  res.status(200).json({ message: "Expense deleted" });
};

module.exports = { getExpenses, addExpense, deleteExpense };
