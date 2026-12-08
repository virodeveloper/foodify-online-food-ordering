import { seedFoods, seedPromos } from "./seedData.js";

/**
 * Idempotent database seeding: safe to run on every start.
 *  - menu and promo codes are inserted only when their collection is empty
 *  - the admin account is created only when ADMIN_EMAIL / ADMIN_PASSWORD are
 *    configured and no account with that email exists yet
 * It goes through the same services and repository ports as the API, so it
 * works against MongoDB and the in-memory repositories alike.
 */
export async function seedDatabase({ repositories, services, config, logger = console }) {
  const summary = { foods: 0, promos: 0, adminCreated: false };

  if ((await repositories.foods.count()) === 0) {
    for (const food of seedFoods) {
      await repositories.foods.create(food);
    }
    summary.foods = seedFoods.length;
  }

  if ((await repositories.promos.findAll()).length === 0) {
    for (const promo of seedPromos) {
      await services.promoService.create(promo);
    }
    summary.promos = seedPromos.length;
  }

  const { email, password, name } = config.admin;
  if (email && password) {
    if (!(await repositories.users.findByEmail(email))) {
      await services.authService.register({ name, email, password, role: "admin" });
      summary.adminCreated = true;
    }
  } else {
    logger.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account was created");
  }

  logger.info(
    `Seed: ${summary.foods} menu items, ${summary.promos} promo codes, admin ${
      summary.adminCreated ? "created" : "unchanged"
    }`
  );
  return summary;
}
