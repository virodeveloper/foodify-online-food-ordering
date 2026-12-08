import userModel from "../../models/userModel.js";
import { UserAccountRepository } from "../ports.js";
import { isValidId, toPlain } from "./mongoHelpers.js";

const toAccount = (doc) => {
  const plain = toPlain(doc);
  if (!plain) return null;
  // The cart belongs to CartRepository; accounts never expose it.
  const { cartData, ...account } = plain;
  return account;
};

export class MongoUserAccountRepository extends UserAccountRepository {
  constructor(model = userModel) {
    super();
    this.model = model;
  }

  async findByEmail(email) {
    return toAccount(await this.model.findOne({ email: String(email).toLowerCase() }).lean());
  }

  async findById(id) {
    if (!isValidId(id)) return null;
    return toAccount(await this.model.findById(id).lean());
  }

  async create(data) {
    const doc = await this.model.create(data);
    return toAccount(doc.toObject());
  }

  async count(filter = {}) {
    return this.model.countDocuments(filter.role ? { role: filter.role } : {});
  }
}
