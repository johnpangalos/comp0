import { StarIcon } from "@heroicons/react/24/outline";
import { useId, useState } from "react";
import { Rating, RatingItem } from "@comp0/react";

export function Example() {
  const [stars, setStars] = useState(3);
  const labelId = useId();

  return (
    <div className="flex flex-col items-center gap-2">
      <span
        id={labelId}
        className="text-base font-medium text-zinc-900 sm:text-sm dark:text-zinc-100"
      >
        Rate your stay
      </span>
      <Rating
        aria-labelledby={labelId}
        className="flex w-fit"
        name="stay"
        value={stars}
        onChange={setStars}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <RatingItem
            key={star}
            value={star}
            inputProps={{ "aria-label": `${star} of 5 stars` }}
            className="cursor-pointer rounded-md p-1 text-zinc-500 ring-teal-600 transition-colors duration-100 ease-out data-active:text-amber-600 data-active:*:fill-current data-focus-visible:ring-2 motion-reduce:transition-none dark:text-zinc-500 dark:ring-teal-400 dark:data-active:text-amber-400"
          >
            <StarIcon aria-hidden="true" className="size-6" />
          </RatingItem>
        ))}
      </Rating>
      <p className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">{stars} of 5 stars</p>
    </div>
  );
}
