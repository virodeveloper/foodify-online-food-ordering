import foodModel from "../../models/foodModel.js";
import { FoodRepository } from "../ports.js";
import { escapeRegex, isValidId, toPlain } from "./mongoHelpers.js";

export class MongoFoodRepository extends FoodRepository {
  constructor(model = foodModel) {
    super();
    this.model = model;
  }

  async findAll({ category, search } = {}) {
    const query = {};
    if (category) query.category = category;
    if (search) query.name = { $regex: escapeRegex(search), $options: "i" };
    const docs = await this.model.find(query).sort({ category: 1, name: 1 }).lean();
    return docs.map(toPlain);
  }

  async findById(id) {
    if (!isValidId(id)) return null;
    return toPlain(await this.model.findById(id).lean());
  }

  async findByIds(ids) {
    const validIds = ids.filter(isValidId);
    if (validIds.length === 0) return [];
    const docs = await this.model.find({ _id: { $in: validIds } }).lean();
    return docs.map(toPlain);
  }

  async create(data) {
    const doc = await this.model.create(data);
    return toPlain(doc.toObject());
  }

  async update(id, changes) {
    if (!isValidId(id)) return null;
    const doc = await this.model
      .findByIdAndUpdate(id, changes, { new: true, runValidators: true })
      .lean();
    return toPlain(doc);
  }

  async delete(id) {
    if (!isValidId(id)) return false;
    const doc = await this.model.findByIdAndDelete(id).lean();
    return Boolean(doc);
  }

  async count() {
    return this.model.countDocuments({});
  }
}
