export class OrderController {
  constructor({ orderService }) {
    this.orderService = orderService;
  }

  paymentMethods = async (_req, res) => {
    res.status(200).json({ success: true, data: this.orderService.paymentMethods() });
  };

  quote = async (req, res) => {
    const quote = await this.orderService.quote(req.body);
    res.status(200).json({ success: true, data: quote });
  };

  place = async (req, res) => {
    const order = await this.orderService.placeOrder(req.user.id, req.body);
    res.status(201).json({ success: true, message: "Order placed successfully", order });
  };

  listMine = async (req, res) => {
    const orders = await this.orderService.listForUser(req.user.id);
    res.status(200).json({ success: true, data: orders });
  };

  listAll = async (_req, res) => {
    const orders = await this.orderService.listAll();
    res.status(200).json({ success: true, data: orders });
  };

  updateStatus = async (req, res) => {
    const order = await this.orderService.updateStatus(req.body.orderId, req.body.status);
    res.status(200).json({ success: true, message: "Status Updated", data: order });
  };
}
