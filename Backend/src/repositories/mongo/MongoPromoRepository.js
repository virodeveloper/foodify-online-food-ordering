import promoModel from "../../models/promoModel.js";
import { PromoRepository } from "../ports.js";
import { isValidId, toPlain } from "./mongoHelpers.js";

const normalise = (code) => String(code).trim().toUpperCase();

export class MongoPromoRepository extends PromoRepository {
  constructor(model = promoModel) {
    super();
    this.model = model;
  }

  async create(data) {
    const doc = await this.model.create({ ...data, promoCode: normalise(data.promoCode) });
    return toPlain(doc.toObject());
  }

  async findAll() {
    const docs = await this.model.find({}).sort({ createdAt: -1 }).lean();
    return docs.map(toPlain);
  }

  async findByCode(code) {
    return toPlain(await this.model.findOne({ promoCode: normalise(code) }).lean());
  }

  async update(id, changes) {
    if (!isValidId(id)) return null;
    const next = { ...changes };
    if (next.promoCode !== undefined) next.promoCode = normalise(next.promoCode);
    const doc = await this.model
      .findByIdAndUpdate(id, next, { new: true, runValidators: true })
      .lean();
    return toPlain(doc);
  }

  async deleteByCode(code) {
    const doc = await this.model.findOneAndDelete({ promoCode: normalise(code) }).lean();
    return Boolean(doc);
  }
}
