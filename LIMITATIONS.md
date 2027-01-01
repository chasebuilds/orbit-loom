# Limitations

- **Not a real solar system.** Units are screen pixels, stars never move, and planets do not pull on each other or on stars. It is a toy that only looks like real orbits.
- **Softened gravity.** The force is softened, so a planet that grazes a star swings around more gently than it would in reality, and orbits precess. That is on purpose (it draws the patterns), but it is not Newtonian.
- **Falling in and escaping.** A planet that gets within a few pixels of a star is removed. So is one that flies more than 6000 units away. Trails it already drew fade out as usual.
- **Mirror is only truly symmetric when the stars are.** Copies turn around the stars' centre of mass. Around one star they stay in step; around two or three uneven stars each copy soon goes its own way. Mirror applies to planets, not to the Star tool, and to new launches, not to planets already flying.
- **Trails are pixels, not data.** Resizing the window or switching theme clears the trail layer (phone address-bar slides are ignored). Share links store the planets and stars, not the picture, so a shared link redraws the pattern from scratch.
- **Share links round to 0.1.** A long-running chaotic system (Trio, or anything with several stars) can drift apart from the original after a while.
- **Caps.** Up to 8 stars and 200 planets, in the app and in share links. Adding a planet past 200 removes the oldest.
- **Performance.** Every frame runs about 8 physics steps per planet per star. A few hundred planets around several stars will drop frames on slow phones. Lower Speed if it stutters.
- **Accessibility.** The canvas has a text description, the buttons and sliders work from the keyboard, and `P` adds a planet without a pointer. Aiming a fling needs a pointer. The pattern itself is visual, with no audio or text version of the orbits. Reduced motion stops the star pulse and the intro animation, but the simulation itself still moves (press Space to pause).
