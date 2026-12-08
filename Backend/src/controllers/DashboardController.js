export class DashboardController {
  constructor({ dashboardService }) {
    this.dashboardService = dashboardService;
  }

  stats = async (_req, res) => {
    const stats = await this.dashboardService.getStats();
    res.status(200).json({ success: true, data: stats });
  };
}
