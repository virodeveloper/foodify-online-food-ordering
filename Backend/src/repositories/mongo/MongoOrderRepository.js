import orderModel from "../../models/orderModel.js";
import { OrderRepository } from "../ports.js";
import { isValidId, toPlain } from "./mongoHelpers.js";

export class MongoOrderRepository extends OrderRepository {
  constructor(model = orderModel) {
    super();
    this.model = model;
  }

  async create(data) {
    const doc = await this.model.create(data);
    return toPlain(doc.toObject());
  }

  async findById(id) {
    if (!isValidId(id)) return null;
    return toPlain(await this.model.findById(id).lean());
  }

  async findByUser(userId) {
    const docs = await this.model.find({ userId: String(userId) }).sort({ date: -1 }).lean();
    return docs.map(toPlain);
  }

  async findAll() {
    const docs = await this.model.find({}).sort({ date: -1 }).lean();
    return docs.map(toPlain);
  }

  async updateStatus(id, status) {
    if (!isValidId(id)) return null;
    const doc = await this.model.findByIdAndUpdate(id, { status }, { new: true }).lean();
    return toPlain(doc);
  }
}
