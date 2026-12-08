export class CartController {
  constructor({ cartService }) {
    this.cartService = cartService;
  }

  add = async (req, res) => {
    const cartData = await this.cartService.addItem(req.user.id, req.body.itemId);
    res.status(200).json({ success: true, message: "Item Added to Cart", cartData });
  };

  remove = async (req, res) => {
    const cartData = await this.cartService.removeItem(req.user.id, req.body.itemId);
    res.status(200).json({ success: true, message: "Item Removed from Cart", cartData });
  };

  get = async (req, res) => {
    const cartData = await this.cartService.getCart(req.user.id);
    res.status(200).json({ success: true, cartData });
  };
}
