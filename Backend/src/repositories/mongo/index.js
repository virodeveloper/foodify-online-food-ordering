import { MongoCartRepository } from "./MongoCartRepository.js";
import { MongoFoodRepository } from "./MongoFoodRepository.js";
import { MongoOrderRepository } from "./MongoOrderRepository.js";
import { MongoPromoRepository } from "./MongoPromoRepository.js";
import { MongoUserAccountRepository } from "./MongoUserAccountRepository.js";

export function createMongoRepositories() {
  return {
    foods: new MongoFoodRepository(),
    users: new MongoUserAccountRepository(),
    carts: new MongoCartRepository(),
    orders: new MongoOrderRepository(),
    promos: new MongoPromoRepository(),
  };
}
