import { Database } from "@azure/cosmos";
import * as E from "fp-ts/Either";
import {
  EntityNotFoundError,
  ServiceUnavailableError,
} from "io-wallet-common/error";
import { describe, expect, it, vi } from "vitest";

import { CosmosDbNonceRepository } from "@/infra/azure/cosmos/nonce";

const buildRepository = (deleteItem: ReturnType<typeof vi.fn>) => {
  const container = {
    item: vi.fn(() => ({ delete: deleteItem })),
  };
  const db = {
    container: vi.fn(() => container),
  };

  return {
    container,
    repository: new CosmosDbNonceRepository(db as unknown as Database),
  };
};

describe("CosmosDbNonceRepository.delete", () => {
  it("deletes the nonce and returns right on success", async () => {
    const deleteItem = vi.fn().mockResolvedValue(undefined);
    const { container, repository } = buildRepository(deleteItem);

    const result = await repository.delete("nonce-1")();

    expect(E.isRight(result)).toBe(true);
    expect(container.item).toHaveBeenCalledWith("nonce-1", "nonce-1");
    expect(deleteItem).toHaveBeenCalledTimes(1);
  });

  it("maps numeric code 404 to EntityNotFoundError", async () => {
    const deleteItem = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("nf"), { code: 404 }));
    const { repository } = buildRepository(deleteItem);

    const result = await repository.delete("nonce-1")();

    expect(E.isLeft(result)).toBe(true);
    if (E.isRight(result)) {
      throw new Error("Expected delete to fail");
    }
    expect(result.left).toBeInstanceOf(EntityNotFoundError);
    expect(result.left.message).toBe("Nonce not found");
  });

  it('maps string code "404" to EntityNotFoundError', async () => {
    const deleteItem = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("nf"), { code: "404" }));
    const { repository } = buildRepository(deleteItem);

    const result = await repository.delete("nonce-1")();

    expect(E.isLeft(result)).toBe(true);
    if (E.isRight(result)) {
      throw new Error("Expected delete to fail");
    }
    expect(result.left).toBeInstanceOf(EntityNotFoundError);
    expect(result.left.message).toBe("Nonce not found");
  });

  it("maps statusCode 404 to EntityNotFoundError", async () => {
    const deleteItem = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("nf"), { statusCode: 404 }));
    const { repository } = buildRepository(deleteItem);

    const result = await repository.delete("nonce-1")();

    expect(E.isLeft(result)).toBe(true);
    if (E.isRight(result)) {
      throw new Error("Expected delete to fail");
    }
    expect(result.left).toBeInstanceOf(EntityNotFoundError);
    expect(result.left.message).toBe("Nonce not found");
  });

  it("maps TimeoutError to ServiceUnavailableError", async () => {
    const timeoutError = new Error("request timed out");
    timeoutError.name = "TimeoutError";
    const deleteItem = vi.fn().mockRejectedValue(timeoutError);
    const { repository } = buildRepository(deleteItem);

    const result = await repository.delete("nonce-1")();

    expect(E.isLeft(result)).toBe(true);
    if (E.isRight(result)) {
      throw new Error("Expected delete to fail");
    }
    expect(result.left).toBeInstanceOf(ServiceUnavailableError);
  });

  it("maps other failures to a generic Error", async () => {
    const deleteItem = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("boom"), { code: 500 }));
    const { repository } = buildRepository(deleteItem);

    const result = await repository.delete("nonce-1")();

    expect(E.isLeft(result)).toBe(true);
    if (E.isRight(result)) {
      throw new Error("Expected delete to fail");
    }
    expect(result.left).not.toBeInstanceOf(EntityNotFoundError);
    expect(result.left).not.toBeInstanceOf(ServiceUnavailableError);
    expect(result.left.name).toBe("Error");
    expect(result.left.message.startsWith("Error deleting nonce")).toBe(true);
  });
});
