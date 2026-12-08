export class PromoController {
  constructor({ promoService }) {
    this.promoService = promoService;
  }

  add = async (req, res) => {
    const promo = await this.promoService.create(req.body);
    res.status(201).json({ success: true, message: "Promo added successfully", data: promo });
  };

  listAll = async (_req, res) => {
    const promos = await this.promoService.listAll();
    res.status(200).json({ success: true, data: promos });
  };

  discountTypes = async (_req, res) => {
    res.status(200).json({ success: true, data: this.promoService.discountTypes() });
  };

  update = async (req, res) => {
    const { promoId, ...changes } = req.body;
    const promo = await this.promoService.update(promoId, changes);
    res.status(200).json({ success: true, message: "Promo updated successfully", data: promo });
  };

  remove = async (req, res) => {
    await this.promoService.remove(req.body.promoCode);
    res.status(200).json({ success: true, message: "Promo deleted successfully" });
  };

  check = async (req, res) => {
    const promo = await this.promoService.getUsable(req.body.promoCode);
    res.status(200).json({ success: true, data: promo });
  };
}
