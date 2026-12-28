# Wreckworks

The whole online game: `index.html` is the page players open, `server.js` runs the three public servers and the servers players make. There is nothing to install and there are no passwords or keys in here.

Start it with `node start.js` (Node.js 18 or newer). It listens on the port in `PORT` and keeps players' servers in the folder in `DATA`, or on the Railway volume if there is one.

`test/live.py` plays the real game as one of two players. The "Online test" action runs both on two separate machines against the address in `test/address.txt`.

The source is in `source/`: `src` (the game), `server`, `tools`, the models and the page. `bundle.py` and `server/build.sh` make `index.html` and `server.js` from it.
