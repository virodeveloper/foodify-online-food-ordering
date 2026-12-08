export class FoodController {
  constructor({ foodService }) {
    this.foodService = foodService;
  }

  list = async (req, res) => {
    const food = await this.foodService.list(req.validatedQuery ?? {});
    res.status(200).json({ success: true, food });
  };

  add = async (req, res) => {
    const food = await this.foodService.add(req.body);
    res.status(201).json({ success: true, message: "Food Item Added Successfully", data: food });
  };

  update = async (req, res) => {
    const food = await this.foodService.update(req.params.id, req.body);
    res.status(200).json({ success: true, message: "Food Item Updated Successfully", data: food });
  };

  remove = async (req, res) => {
    await this.foodService.remove(req.body.id);
    res.status(200).json({ success: true, message: "Food Item Deleted Successfully" });
  };
}
