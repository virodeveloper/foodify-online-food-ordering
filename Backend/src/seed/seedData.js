const photo = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&h=400&q=70`;

const item = (category, name, price, type, serve, imageId, description) => ({
  category,
  name,
  price,
  type,
  serve,
  image: photo(imageId),
  description,
});

/** Demo menu. Prices are in Pakistani rupees. Photos are served by Unsplash. */
export const seedFoods = [
  item("Burgers", "Classic Beef Burger", 650, "Non-Veg", "1 person", "1568901346375-23c9450c58cd",
    "Flame-grilled beef patty, cheddar, lettuce, tomato and house sauce in a toasted sesame bun."),
  item("Burgers", "Zinger Burger", 550, "Non-Veg", "1 person", "1606755962773-d324e0a13086",
    "Crispy fried chicken fillet with spicy mayo and crunchy slaw."),
  item("Burgers", "Double Smash Burger", 890, "Non-Veg", "1 person", "1553979459-d2229ba7433b",
    "Two smashed beef patties, double cheese, caramelised onions and pickles."),

  item("Pizza", "Chicken Tikka Pizza", 1250, "Non-Veg", "2-3 persons", "1565299624946-b28f40a0ae38",
    "Stone-baked medium pizza topped with chicken tikka, onions, capsicum and mozzarella."),
  item("Pizza", "Pepperoni Pizza", 1350, "Non-Veg", "2-3 persons", "1574071318508-1cdbab80d002",
    "Loaded beef pepperoni on rich tomato sauce with stretchy mozzarella."),
  item("Pizza", "Margherita Pizza", 1100, "Veg", "2-3 persons", "1604382354936-07c5d9983bd3",
    "Classic tomato, fresh basil and mozzarella on a thin hand-tossed crust."),

  item("Biryani", "Chicken Biryani", 450, "Non-Veg", "1 person", "1631515243349-e0cb75fb8d3a",
    "Aromatic basmati rice layered with spiced chicken, served with raita."),
  item("Biryani", "Beef Biryani", 520, "Non-Veg", "1 person", "1642821373181-696a54913e93",
    "Slow-cooked beef and long-grain rice with saffron, fried onions and mint."),
  item("Biryani", "Chicken Fried Rice", 480, "Non-Veg", "1 person", "1603133872878-684f208fb84b",
    "Wok-tossed rice with chicken, egg and spring vegetables."),

  item("BBQ", "Chicken Tikka", 480, "Non-Veg", "1 person", "1555939594-58d7cb561ad1",
    "Charcoal-grilled chicken pieces marinated overnight in yoghurt and spices."),
  item("BBQ", "Seekh Kebab", 520, "Non-Veg", "4 pieces", "1599487488170-d11ec9c172f0",
    "Minced beef skewers with green chilli and coriander, grilled over open flame."),
  item("BBQ", "BBQ Beef Ribs", 1450, "Non-Veg", "2 persons", "1529193591184-b1d58069ecdd",
    "Fall-off-the-bone ribs glazed with smoky barbecue sauce."),

  item("Pasta", "Penne Arrabbiata", 690, "Veg", "1 person", "1621996346565-e3dbc646d9a9",
    "Penne in a spicy tomato and garlic sauce finished with parmesan."),
  item("Pasta", "Creamy Alfredo Pasta", 790, "Non-Veg", "1 person", "1551183053-bf91a1d81141",
    "Pasta in a creamy white sauce with grilled chicken and mushrooms."),

  item("Sides", "French Fries", 250, "Veg", "1 person", "1576107232684-1279f390859f",
    "Golden, crispy and lightly salted. Served with ketchup."),
  item("Sides", "Crispy Fried Chicken", 590, "Non-Veg", "3 pieces", "1626082927389-6cd097cdc6ec",
    "Crunchy, juicy fried chicken with our secret spice coating."),
  item("Sides", "Onion Rings", 280, "Veg", "8 pieces", "1639024471283-03518883512d",
    "Thick-cut onion rings in a crisp golden batter."),
  item("Sides", "Honey Glazed Wings", 620, "Non-Veg", "6 pieces", "1567620832903-9fc6debc209f",
    "Sticky honey-chilli chicken wings with a garlic dip."),

  item("Desserts", "Chocolate Fudge Cake", 450, "Veg", "1 slice", "1578985545062-69928b1d9587",
    "Rich layered chocolate sponge with dark fudge frosting."),
  item("Desserts", "Glazed Donuts", 350, "Veg", "3 pieces", "1551024601-bec78aea704b",
    "Freshly made donuts with assorted glazes and sprinkles."),
  item("Desserts", "Strawberry Cream Cake", 420, "Veg", "1 slice", "1565958011703-44f9829ba187",
    "Light vanilla sponge with whipped cream and fresh strawberries."),

  item("Drinks", "Oreo Milkshake", 390, "Veg", "1 glass", "1572490122747-3968b75cc699",
    "Thick vanilla shake blended with cookies and topped with cream."),
  item("Drinks", "Mint Margarita", 250, "Veg", "1 glass", "1513558161293-cdaf765ed2fd",
    "Chilled lemon and fresh mint cooler."),
  item("Drinks", "Iced Lemon Tea", 220, "Veg", "1 glass", "1556679343-c7306c1976bc",
    "Freshly brewed tea over ice with lemon."),
];

const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const seedPromos = [
  { promoCode: "WELCOME10", discount: 10, discountType: "percentage", isActive: true, expiryDate: inDays(365) },
  { promoCode: "FLAT200", discount: 200, discountType: "amount", isActive: true, expiryDate: inDays(365) },
  { promoCode: "FREEDEL", discount: 0, discountType: "free_delivery", isActive: true, expiryDate: inDays(365) },
];
