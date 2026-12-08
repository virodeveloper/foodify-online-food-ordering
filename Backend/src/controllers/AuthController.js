/**
 * Controllers have one job: translate HTTP <-> service calls. No business
 * rules, no database access. Methods are arrow properties so they can be
 * passed to the router without losing `this`.
 */
export class AuthController {
  constructor({ authService }) {
    this.authService = authService;
  }

  register = async (req, res) => {
    const session = await this.authService.register(req.body);
    res.status(201).json({ success: true, message: "User Registered", ...session });
  };

  login = async (req, res) => {
    const session = await this.authService.login(req.body);
    res.status(200).json({ success: true, message: "User Logged In", ...session });
  };

  loginAdmin = async (req, res) => {
    const session = await this.authService.loginAdmin(req.body);
    res.status(200).json({ success: true, message: "Admin Logged In", ...session });
  };

  me = async (req, res) => {
    const user = await this.authService.getProfile(req.user.id);
    res.status(200).json({ success: true, user });
  };
}
