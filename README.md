# Eagle landing

A browser game. You stand in the full-scale cabin of *Eagle*, Apollo 11's lunar module, and fly the last part of the trip down to the Moon. The guidance computer in the cabin runs Luminary 099, the real program from 1969.

It is made for phones first, and works in a desktop browser too.

## Run it

There is nothing to build or install. The game is the `site` folder, but it has to come from a web server, because browsers block some of its files if you open `index.html` directly. If you have Python:

    cd site
    python -m http.server 8000

Then open http://localhost:8000.

`wrangler.jsonc` is the settings file for hosting the same folder on Cloudflare.

## What is real and what is not

The guidance program is real, and the ground around the landing site comes from surveys by spacecraft. Other parts are simplified or guessed. Except in the replay of the 1969 landing, the radio and cabin voices are computer-generated. They are not the crew's voices.

[site/SOURCES.md](site/SOURCES.md) lists where things came from and what was guessed. It mentions some scripts and working files that are not in this repo.

## Credits

The author designed and directed the game. Claude, an AI made by Anthropic, wrote the code, most of the text and this README.

The game is built on other people's work:

- [Project Apollo - NASSP](https://github.com/orbiternassp/NASSP): the models of the cabin, *Eagle* and *Columbia*, and the starting point for the flight (GPL-2.0)
- [Virtual AGC](https://www.ibiblio.org/apollo/), by Ronald Burkey and others: the copy of Luminary 099, and yaAGC, the program that runs it (GPL-2.0)
- [webAGC](https://github.com/michaelfranzl/webAGC), by Michael Franzl: yaAGC for web browsers (GPL-2.0)
- [HYG star database](https://github.com/astronexus/HYG-Database), by astronexus: star positions, changed for this game (CC BY-SA 4.0)
- [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M): the computer-generated voices (Apache 2.0)
- [Apollo 11 Lunar Surface Journal](https://apollojournals.org/alsj/a11/a11.landing.html): NASA's recording of the landing, with audio files by John Stoll and clips by Ken Glover
- [three.js](https://threejs.org/): 3D drawing (MIT)
- LROC (NASA/GSFC/Arizona State University), the LOLA and Kaguya teams, and USGS: the Moon's surface
- NASA and Grumman: photos and handbook pages

NASA does not endorse this game.

## License

The game's own code is free software under the GNU General Public License, version 2 or later. The license text is in [site/agc/LICENSE-GPL2.txt](site/agc/LICENSE-GPL2.txt). Other people's work keeps the license shown above.
