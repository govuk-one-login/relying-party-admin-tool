import { chunk } from "./arrays.js";

describe("chunk", () => {
  it("should split items into chunks of the given size", () => {
    expect(chunk([1, 2, 3, 4], 2)).toStrictEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it("should put the remaining items in a smaller last chunk", () => {
    expect(chunk([1, 2, 3], 2)).toStrictEqual([[1, 2], [3]]);
  });

  it("should return one chunk when there are fewer items than the size", () => {
    expect(chunk([1, 2], 5)).toStrictEqual([[1, 2]]);
  });

  it("should return no chunks for an empty array", () => {
    expect(chunk([], 2)).toStrictEqual([]);
  });
});
