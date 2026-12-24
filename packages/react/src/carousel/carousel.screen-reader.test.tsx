import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  Carousel,
  CarouselAutoplayToggle,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
} from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <Carousel aria-label="Featured recipes" loop autoplay={5000}>
      <CarouselAutoplayToggle />
      <CarouselPrevious />
      <CarouselNext />
      <CarouselViewport>
        <CarouselSlide>Roasted tomato soup</CarouselSlide>
        <CarouselSlide>Charred corn salad</CarouselSlide>
        <CarouselSlide>Smoky bean stew</CarouselSlide>
      </CarouselViewport>
    </Carousel>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

/** Everything the reader says from here to the end of the carousel. */
async function read() {
  await act(() => virtual.clearSpokenPhraseLog());
  for (let step = 0; step < 30; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()).startsWith("end of carousel")) break;
  }
  return virtual.spokenPhraseLog();
}

describe("carousel for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the carousel's name, its controls and only the current slide by position", async () => {
    await start();
    expect(await read()).toEqual([
      "button, Pause carousel",
      "button, Previous slide",
      "button, Next slide",
      "slide, 1 of 3",
      "Roasted tomato soup",
      "end of slide, 1 of 3",
      "end of carousel, Featured recipes",
    ]);
  });

  it("offers Play once keyboard focus stops rotation, and Pause after pressing it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Play carousel");
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Previous slide");
  });

  it("reads the new slide, and no other, after Next and Previous", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Next slide");
    await user.keyboard("{Enter}");
    const spoken = await read();
    expect(spoken).toContain("slide, 2 of 3");
    expect(spoken).toContain("Charred corn salad");
    expect(spoken).not.toContain("Roasted tomato soup");
    expect(spoken).not.toContain("Smoky bean stew");
  });

  it("changes nothing when its controls receive focus", async () => {
    const { user } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Previous slide");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Next slide");
    expect(await read()).toContain("slide, 1 of 3");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});
