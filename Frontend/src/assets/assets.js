import add_icon_white from "./add_icon_white.png";
import add_icon_green from "./add_icon_green.png";
import remove_icon_red from "./remove_icon_red.png";
import VegIcon from "./VegIcon.png";
import NonVegIcon from "./NonVegIcon.png";

export const assets = {
  add_icon_green,
  add_icon_white,
  remove_icon_red,
  VegIcon,
  NonVegIcon,
};

const thumb = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=240&h=240&q=70`;

export const menu_list = [
  { menu_name: "Burgers", menu_image: thumb("1568901346375-23c9450c58cd") },
  { menu_name: "Pizza", menu_image: thumb("1513104890138-7c749659a591") },
  { menu_name: "Biryani", menu_image: thumb("1563379091339-03b21ab4a4f8") },
  { menu_name: "BBQ", menu_image: thumb("1544025162-d76694265947") },
  { menu_name: "Pasta", menu_image: thumb("1563379926898-05f4575a45d8") },
  { menu_name: "Sides", menu_image: thumb("1573080496219-bb080dd4f877") },
  { menu_name: "Desserts", menu_image: thumb("1563805042-7684c019e1cb") },
  { menu_name: "Drinks", menu_image: thumb("1497534446932-c925b458314e") },
];

export const offers = [
  { code: "WELCOME10", title: "10% off", text: "On your whole order" },
  { code: "FLAT200", title: "Rs 200 off", text: "Flat discount on any order" },
  { code: "FREEDEL", title: "Free delivery", text: "We cover the delivery fee" },
];
