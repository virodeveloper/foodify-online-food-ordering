import { NotFoundError } from "../core/errors.js";

/** Menu management use cases. */
export class FoodService {
  constructor({ foods }) {
    this.foods = foods;
  }

  list(filter = {}) {
    return this.foods.findAll(filter);
  }

  async get(id) {
    const food = await this.foods.findById(id);
    if (!food) throw new NotFoundError("Food item not found");
    return food;
  }

  add(data) {
    return this.foods.create(data);
  }

  async update(id, changes) {
    const food = await this.foods.update(id, changes);
    if (!food) throw new NotFoundError("Food item not found");
    return food;
  }

  async remove(id) {
    const deleted = await this.foods.delete(id);
    if (!deleted) throw new NotFoundError("Food item not found");
  }
}
