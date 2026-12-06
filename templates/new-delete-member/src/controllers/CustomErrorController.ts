import {
  Command,
  ErrorContext,
  ErrorController,
  Logger,
} from "@delivery-junior/node-iris";

@ErrorController
class CustomErrorController {
  private logger: Logger;

  constructor() {
    this.logger = new Logger(CustomErrorController.name);
  }

  /** 컨트롤러 메서드에서 난 예외가 ErrorContext 로 전달됩니다 */
  @Command
  async onError(context: ErrorContext) {
    const { exception } = context;
    this.logger.error("Bot Error", exception, {
      event: context.event,
      message: exception?.message || "Unknown error",
      stack: exception?.stack,
    });
  }
}

export default CustomErrorController;
