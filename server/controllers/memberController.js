const Expense = require("../models/Expense");
const ApiError = require("../utils/ApiError");
const { findOwnedTrip } = require("./tripController");
const { splitBill } = require("../services/splitBill");

const MAX_MEMBERS = 12; // splitBill.js tries every group of people, which doubles with each one

const addMember = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  const { name } = req.body;

  if (trip.members.length >= MAX_MEMBERS) {
    throw new ApiError(409, `A trip can have up to ${MAX_MEMBERS} people.`);
  }
  if (trip.members.some((member) => member.name.toLowerCase() === name.toLowerCase())) {
    throw new ApiError(409, `${name} is already on this trip.`);
  }

  trip.members.push({ name });
  await trip.save();

  res.status(201).json(trip.members.at(-1));
};

const deleteMember = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  const member = trip.members.id(req.params.memberId);
  if (!member) throw new ApiError(404, "Person not found");

  // Without this person, the shares of those expenses would no longer add up.
  const expenses = await Expense.find({ tripId: trip._id });
  const isUsed = expenses.some(({ paidBy, splitBetween }) =>
    [paidBy, ...splitBetween].some((id) => member._id.equals(id))
  );
  if (isUsed) {
    throw new ApiError(409, `${member.name} is part of an expense. Delete that expense first.`);
  }

  member.deleteOne();
  await trip.save();

  res.status(200).json({ message: "Person removed" });
};

const getBalances = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  const expenses = await Expense.find({ tripId: trip._id });
  const memberIds = trip.members.map(({ _id }) => String(_id));

  res.status(200).json(splitBill(memberIds, expenses, trip.currency));
};

module.exports = { addMember, deleteMember, getBalances };
