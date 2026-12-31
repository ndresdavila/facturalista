import type { InterpretationResult, OrderInterpreter } from "../../application/ports.js";
import { isUnsafeInstruction } from "./safety.js";

export class CompositeOrderInterpreter implements OrderInterpreter {
  constructor(
    private readonly primary: OrderInterpreter,
    private readonly fallback: OrderInterpreter,
  ) {}

  async interpret(originalText: string): Promise<InterpretationResult> {
    if (isUnsafeInstruction(originalText)) {
      return this.fallback.interpret(originalText);
    }

    try {
      const result = await this.primary.interpret(originalText);
      if (result.issues.some((issue) => issue.code === "unsafe_instruction")) {
        return result;
      }
      return result;
    } catch {
      return this.fallback.interpret(originalText);
    }
  }
}
