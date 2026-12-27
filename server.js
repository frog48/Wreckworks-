var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { websocketMask, websocketUnmask } = require("http");
    var {
      types: { isAnyArrayBuffer }
    } = require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list2, totalLength) {
      if (list2.length === 0) return EMPTY_BUFFER;
      if (list2.length === 1) return list2[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list2.length; i++) {
        const buf = list2[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list2, totalLength) {
      if (list2.length === 0) return EMPTY_BUFFER;
      if (list2.length === 1) {
        const buf = list2[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list2.length; i++) {
        const buf = list2[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module2.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module2.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib2 = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib2.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib2.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib2.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib2.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib2.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len2 = buf.length;
      let i = 0;
      while (i < len2) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len2 || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len2 || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len2 || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head2 = this._buffers[this._headIndex];
        if (n === head2.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head2.length !== head2.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head2);
            return dst2;
          }
          return head2;
        }
        if (n < head2.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head2.buffer,
            head2.byteOffset + n,
            head2.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head2.buffer, head2.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head2.buffer, head2.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list2, cb) {
        if (list2.length === 2) {
          this._socket.cork();
          this._socket.write(list2[0]);
          this._socket.write(list2[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list2[0], cb);
        }
      }
    };
    module2.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http2 = require("http");
    var net = require("net");
    var querystring = require("querystring");
    var tls = require("tls");
    var { randomBytes: randomBytes2, createHash: createHash2 } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL: URL2 } = require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head2, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head2.length > 0) socket.unshift(head2);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes2(16).toString("base64");
      const request = isSecure ? https.request : http2.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head2) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head2, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http2 = require("http");
    var { Duplex } = require("stream");
    var { createHash: createHash2 } = require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http2.createServer((req, res) => {
            const body = http2.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head2) => {
              this.handleUpgrade(req, socket, head2, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head2, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head2,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head2, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head2, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head2, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http2.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http2.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// server/server.js
var import_node_http = __toESM(require("node:http"));
var import_node_fs2 = __toESM(require("node:fs"));
var import_node_path2 = __toESM(require("node:path"));
var import_node_zlib = __toESM(require("node:zlib"));
var import_node_crypto3 = require("node:crypto");

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// src/net/places.js
var SPEED_PTS = [[-120, 100], [-20, 100], [80, 100], [150, 96], [208, 72], [238, 22], [232, -40], [206, -96], [170, -148], [166, -204], [148, -262], [92, -306], [10, -330], [-100, -340], [-210, -336], [-310, -326], [-384, -304], [-418, -256], [-396, -208], [-338, -196], [-262, -200], [-196, -186], [-160, -146], [-168, -98], [-218, -66], [-292, -66], [-372, -60], [-446, -34], [-484, 20], [-470, 72], [-414, 98], [-330, 100], [-220, 100]];

// src/net/course.js
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
var lerp = (a, b, t) => a + (b - a) * t;
function makeCourse(PTS, HALF) {
  const n = PTS.length, g = (i) => PTS[(i + n) % n], raw = [], cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) raw.push([0, 1].map((q) => cat(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q], k / 24)));
  raw.push([...raw[0]]);
  const S2 = [0];
  for (let i = 1; i < raw.length; i++) S2.push(S2[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len2 = S2.at(-1), N = Math.round(len2 / 4), P = [], st = len2 / N;
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * st;
    while (S2[j + 1] < s) j++;
    const t = (s - S2[j]) / (S2[j + 1] - S2[j]);
    P.push([lerp(raw[j][0], raw[j + 1][0], t), lerp(raw[j][1], raw[j + 1][1], t)]);
  }
  const T = P.map((_, i) => {
    const a = P[(i + N - 1) % N], b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }), curv = (Q) => Q.map((_, i) => {
    const a = Q[(i + N - 2) % N], b = Q[i], c = Q[(i + 2) % N], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], cr = u[0] * v[1] - u[1] * v[0], d = Math.hypot(...u) * Math.hypot(...v) * Math.hypot(c[0] - a[0], c[1] - a[1]);
    return 2 * cr / d;
  }), K = curv(P);
  const off = new Float32Array(N), at2 = (i) => {
    const k = (i + N) % N;
    return [P[k][0] - T[k][1] * off[k], P[k][1] + T[k][0] * off[k]];
  }, W = HALF - 1.75;
  for (let it = 0; it < 900; it++) for (const w of [1, 3]) for (let i = it % 2; i < N; i += 2) {
    const a = at2(i - w), b = at2(i + w), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = -(m[0] - P[i][0]) * T[i][1] + (m[1] - P[i][1]) * T[i][0];
    off[i] += (clamp(q, -W, W) - off[i]) * 0.55;
  }
  for (let it = 0; it < 6; it++) for (let i = 0; i < N; i++) off[i] = (off[(i + N - 1) % N] + 2 * off[i] + off[(i + 1) % N]) / 4;
  const line = P.map((_, i) => at2(i)), KL = curv(line).map((_, i, A2) => {
    let s = 0;
    for (let k = -2; k <= 2; k++) s += A2[(i + k + N) % N];
    return s / 5;
  });
  const C = { N, len: len2, step: st, P, T, K, off, line, KL, half: HALF };
  C.on = (x, z2, hint = -1) => on(C, x, z2, hint);
  C.at = (s, lat = 0) => at_(C, s, lat);
  return C;
}
function on(C, x, z2, hint) {
  const { P, T, N, step } = C;
  let b = 0, d = 1e18;
  const go = (i0, i1, k) => {
    for (let i = i0; i < i1; i += k) {
      const q = P[(i + N) % N], e = (q[0] - x) ** 2 + (q[1] - z2) ** 2;
      if (e < d) {
        d = e;
        b = (i + N) % N;
      }
    }
  };
  if (hint >= 0) go(hint - 12, hint + 13, 1);
  if (hint < 0 || d > 900) {
    d = 1e18;
    go(0, N, 4);
    const c = b;
    go(c - 4, c + 5, 1);
  }
  const p = P[b], t = T[b], u = (x - p[0]) * t[0] + (z2 - p[1]) * t[1], v = -(x - p[0]) * t[1] + (z2 - p[1]) * t[0];
  let s = b * step + u;
  if (s < 0) s += C.len;
  if (s >= C.len) s -= C.len;
  return { i: b, s, lat: v, d: Math.sqrt(d) };
}
function at_(C, s, lat) {
  const { P, T, N, step, len: len2 } = C;
  s = (s % len2 + len2) % len2;
  const f = s / step, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f), tx = lerp(T[i][0], T[j][0], t), tz = lerp(T[i][1], T[j][1], t), l = Math.hypot(tx, tz);
  return { x: lerp(P[i][0], P[j][0], t) - tz / l * lat, z: lerp(P[i][1], P[j][1], t) + tx / l * lat, tx: tx / l, tz: tz / l };
}
function streets(corners, r) {
  const n = corners.length, P = [];
  for (let i = 0; i < n; i++) {
    const a2 = corners[(i + n - 1) % n], b2 = corners[i], c = corners[(i + 1) % n], u = [a2[0] - b2[0], a2[1] - b2[1]], v = [c[0] - b2[0], c[1] - b2[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), p = [b2[0] + u[0] / lu * r, b2[1] + u[1] / lu * r], q = [b2[0] + v[0] / lv * r, b2[1] + v[1] / lv * r];
    const last2 = P.at(-1);
    if (last2) for (let k = 1, m2 = Math.floor(Math.hypot(p[0] - last2[0], p[1] - last2[1]) / 30); k <= m2; k++) P.push([lerp(last2[0], p[0], k / (m2 + 1)), lerp(last2[1], p[1], k / (m2 + 1))]);
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      P.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b2[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b2[1] + t * t * q[1]]);
    }
  }
  const a = P.at(-1), b = P[0], m = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 30);
  for (let k = 1; k <= m; k++) P.push([lerp(a[0], b[0], k / (m + 1)), lerp(a[1], b[1], k / (m + 1))]);
  return P;
}

// src/net/mxtrack.js
var clamp2 = (v, a, b) => Math.max(a, Math.min(b, v));
var lerp2 = (a, b, t) => a + (b - a) * t;
var ss = (a, b, x) => {
  const t = clamp2((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var MXF = { x: -1032, z: -332, L: 352, name: "Hollow Creek MX" };
function path(V2, step = 0.5) {
  const n = V2.length, raw = [], push = (x, z2) => {
    const q = raw.at(-1);
    if (!q || Math.hypot(q[0] - x, q[1] - z2) > 1e-4) raw.push([x, z2]);
  };
  for (let i = 0; i < n; i++) {
    const a = V2[(i + n - 1) % n], b = V2[i], c = V2[(i + 1) % n], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), d1 = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], d2 = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], g = Math.sign(d1[0] * d2[1] - d1[1] * d2[0]) || 1, th = Math.acos(clamp2(d1[0] * d2[0] + d1[1] * d2[1], -1, 1)), r = b[2], t = r * Math.tan(th / 2), p = [b[0] - d1[0] * t, b[1] - d1[1] * t], o = [p[0] - d1[1] * g * r, p[1] + d1[0] * g * r], m = Math.max(2, Math.ceil(r * th / 0.4));
    for (let k = 0; k <= m; k++) {
      const f = g * th * k / m, x = p[0] - o[0], z2 = p[1] - o[1];
      push(o[0] + x * Math.cos(f) - z2 * Math.sin(f), o[1] + x * Math.sin(f) + z2 * Math.cos(f));
    }
  }
  raw.push([...raw[0]]);
  const S2 = [0];
  for (let i = 1; i < raw.length; i++) S2.push(S2[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len0 = S2.at(-1), N = Math.round(len0 / step), at2 = (s) => {
    let a = 0, b = S2.length - 1;
    while (b - a > 1) {
      const m = a + b >> 1;
      S2[m] <= s ? a = m : b = m;
    }
    const t = (s - S2[a]) / (S2[b] - S2[a] || 1);
    return [lerp2(raw[a][0], raw[b][0], t), lerp2(raw[a][1], raw[b][1], t)];
  };
  let P = Array.from({ length: N }, (_, i) => at2(i / N * len0));
  for (let k = 0; k < 14; k++) P = P.map((p, i) => {
    const a = P[(i + N - 1) % N], b = P[(i + 1) % N];
    return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
  });
  const T = P.map((_, i) => {
    const a = P[(i + N - 1) % N], b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }), D = len0 / N;
  let K = T.map((t, i) => {
    const q = T[(i + 1) % N], o = T[(i + N - 1) % N];
    return (o[0] * q[1] - o[1] * q[0]) / (2 * D);
  });
  {
    const r = Math.round(3 / D);
    K = K.map((_, i) => {
      let k = 0;
      for (let j = -r; j <= r; j++) k += K[(i + j + N) % N];
      return k / (2 * r + 1);
    });
  }
  return { N, step: D, len: len0, P, T, K };
}
function shape(J2, x) {
  const { up, h, gap, down } = J2, h2 = J2.h2 ?? h, land = (q) => h2 * (1 - q) ** 1.35;
  if (x <= -up || x >= gap + down) return 0;
  if (x <= 0) return h * ((x + up) / up) ** 1.55;
  if (x >= gap) return land((x - gap) / down);
  if (J2.t === "table") return lerp2(h, h2, x / gap);
  const low = 0.16 * h, back = Math.min(2.4, gap * 0.3), rise = Math.min(6, gap * 0.44);
  if (x < back) return lerp2(h, low, ss(0, back, x) * 0.6 + 0.4 * x / back);
  let y = low;
  if (J2.t === "triple") y += (0.72 * h - low) * Math.max(0, Math.cos((x - gap * 0.52) / 2.7 * 1.5708)) * (Math.abs(x - gap * 0.52) < 2.7 ? 1 : 0);
  if (x > gap - rise) y = Math.max(y, lerp2(low, h2, ((x - gap + rise) / rise) ** 1.2));
  return y;
}
var J = (t, u, v, h, up, gap, down, o = {}) => ({ t, u, v, h, up, gap, down, ...o });
var RACE = {
  V: [[250, 322, 16], [56, 322, 19], [56, 284, 19], [229, 284, 14], [229, 186, 11], [98, 186, 11], [98, 238, 11], [30, 238, 12], [30, 32, 34], [172, 32, 14], [172, 120, 11], [262, 120, 13], [262, 34, 26], [320, 34, 26], [320, 152, 12], [250, 152, 12]],
  w: 5,
  jumps: [J("table", 92, 284, 1.9, 8, 10.5, 9.5, { n: "Mill Table" }), J("double", 150, 284, 1.8, 8, 11.5, 10, { n: "Creek Double" }), J("table", 30, 172, 1.3, 6.5, 7, 8, { h2: 1.7, n: "Step-up" }), J("double", 104, 32, 1.1, 6, 10, 11, { h2: 0.8, n: "Step-down" }), J("table", 172, 62, 1.5, 7, 7.5, 8, { n: "Hip" }), J("double", 203, 120, 1.3, 6.5, 8, 8, { n: "Short Double" }), J("table", 262, 92, 1.4, 6.5, 8, 8), J("triple", 320, 82, 2.3, 9.5, 17.5, 12, { n: "The Hollow" }), J("table", 250, 208, 2.2, 9, 12, 11, { n: "Finish" })],
  whoops: [[229, 263, 229, 215, 4.5, 0.48]],
  bumps: [[212, 186, 1.15, 3.6], [203, 186, 0.95, 3.6], [194, 186, 1.35, 3.8], [184.5, 186, 1, 3.6], [175, 186, 1.35, 3.8], [165, 186, 0.9, 3.4], [156, 186, 1.2, 3.8], [290, 152, 0.8, 5]],
  hills: [[62, 56, 13, 60], [292, 50, 7, 52], [138, 96, 5, 34], [150, 236, 2.2, 30]],
  dirt: [[98, 212, 26, 0.2, 0.58], [310, 152, 60, 0.17, 0.3], [56, 303, 40, 0.12, 0.46], [172, 90, 30, 0.1, 0.5]],
  line: [250, 214],
  gate: [306, 322],
  drop: 0
};
var PLAY = {
  V: [[34, 106, 9], [110, 106, 11], [110, 20, 11], [82, 20, 8], [82, 44, 7], [58, 44, 7], [58, 20, 7], [34, 20, 8]],
  w: 3.2,
  jumps: [J("table", 52, 106, 0.8, 4.4, 4.5, 5.5), J("table", 77, 106, 1.25, 6, 6.5, 7), J("double", 110, 50, 1, 5.5, 6, 6)],
  whoops: [[110, 91, 110, 67, 4, 0.36]],
  bumps: [[34, 40, 0.7, 3.4], [34, 49, 0.9, 3.6], [34, 58, 0.6, 3.2], [96, 20, 0.6, 3]],
  hills: [[70, 34, 2.6, 15], [118, 118, 2, 14], [16, 14, 2.4, 16], [96, 70, 1.4, 11]],
  dirt: [[46, 20, 18, 0.12, 0.52]],
  line: [34, 82],
  /** ramps in the middle to ride one at a time: small, medium, larger. They all run east */
  ramps: [J("table", 58, 60, 0.55, 3.6, 3.2, 4.5, { w: 2.3 }), J("table", 57, 74, 1.05, 5.4, 5.5, 6.5, { w: 2.5 }), J("table", 57, 90, 1.65, 7.2, 8.5, 8.5, { w: 2.8 })]
};
var make = (Q, B) => {
  const R = path(Q.V);
  {
    let b = 0, d = 1e9;
    R.P.forEach((p, i) => {
      const e = (p[0] - Q.line[0]) ** 2 + (p[1] - Q.line[1]) ** 2;
      if (e < d) {
        d = e;
        b = i;
      }
    });
    for (const k of ["P", "T", "K"]) R[k] = [...R[k].slice(b), ...R[k].slice(0, b)];
  }
  const near2 = (u, v) => {
    let b = 0, d = 1e9;
    R.P.forEach((p, i) => {
      const e = (p[0] - u) ** 2 + (p[1] - v) ** 2;
      if (e < d) {
        d = e;
        b = i;
      }
    });
    return b;
  }, o = { ...R, ...Q, B, near: near2 };
  o.jumps = Q.jumps.map((j) => ({ ...j, s: near2(j.u, j.v) * R.step }));
  o.rolls = Q.bumps.map(([u, v, h, r]) => ({ s: near2(u, v) * R.step, h, r }));
  o.whoop = Q.whoops.map(([a, b, c, d, sp, h]) => ({ a: near2(a, b) * R.step, b: near2(c, d) * R.step, sp, h }));
  o.s0 = near2(...Q.line) * R.step;
  o.built = (s) => {
    const L = R.len, rel = (q) => {
      let x = s - q;
      if (x > L / 2) x -= L;
      if (x < -L / 2) x += L;
      return x;
    };
    let y = 0;
    for (const j of o.jumps) y = Math.max(y, shape(j, rel(j.s)));
    for (const b of o.rolls) {
      const x = rel(b.s);
      if (Math.abs(x) < b.r) y = Math.max(y, b.h * Math.cos(x / b.r * 1.5708) ** 2);
    }
    for (const w of o.whoop) {
      const x = rel(w.a), l = rel(w.b) - x;
      void l;
      const m = ((w.b - w.a) % L + L) % L;
      if (x > 0 && x < m) y = Math.max(y, w.h * 0.5 * (1 - Math.cos(x / w.sp * 6.2832)) * ss(0, 2, x) * ss(m, m - 2, x));
    }
    return y;
  };
  return o;
};
var A = null;
var race = () => A ||= make(RACE, MXF);

// src/net/rules.js
var PROTOCOL = 2;
var AUTO_CAP = 20;
var CAP_MIN = 2;
var CAP_MAX = 30;
var RATE = 20;
var SEASONS = ["Summer", "Fall", "Winter", "Spring"];
var AUTO_WEATHER = {
  Summer: { Clear: 10, Drizzle: 3, Rain: 3, Thunderstorm: 2 },
  Fall: { Clear: 6, Cloudy: 5, Drizzle: 3, Rain: 3, Thunderstorm: 2 },
  Winter: { Clear: 5, Cloudy: 5, Snowy: 5, "Heavy snow": 3, Hail: 1.5 },
  Spring: { Clear: 6, Cloudy: 4, Drizzle: 4, Rain: 3, Thunderstorm: 2 }
};
var allowedWeather = (season, w) => season === "Winter" ? /^(Clear|Cloudy|Drizzle|Rain|Snowy|Heavy snow|Hail)$/.test(w) : /^(Clear|Cloudy|Drizzle|Rain|Thunderstorm)$/.test(w);
var FLOW = [0, 24, 72, 360];
var DAY_MS = 86400 / 72 * 1e3;
var SEASON_DAYS = 5;
var WEATHER_MS = DAY_MS / 4;
var hash = (a, b) => {
  let h = a * 374761393 + b * 668265263 | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h ^= h >>> 16;
  h = Math.imul(h, 2246822519);
  return ((h ^ h >>> 15) >>> 0) / 4294967296;
};
function autoWorld(k, now) {
  const day = now / DAY_MS + k * SEASON_DAYS + k * 0.31, d = Math.floor(day), season = SEASONS[Math.floor(d / SEASON_DAYS) % 4], slot = Math.floor(day * 4), T = AUTO_WEATHER[season], sum = Object.values(T).reduce((a, b) => a + b, 0);
  let r = hash(slot, 77 + k * 1e3) * sum, weather = "Clear";
  for (const [w, p] of Object.entries(T)) {
    if (r < p) {
      weather = w;
      break;
    }
    r -= p;
  }
  return { season, weather, hour: day % 1 * 24, flow: 72, day: d % SEASON_DAYS + 1, rain: 100, snow: 100, wind: 100, hail: 1, change: 1, boats: 100 };
}
var OWNER = {
  season: (v) => SEASONS.includes(v),
  weather: (v) => typeof v === "string" && v.length < 20,
  hour: (v) => Number.isFinite(v) && v >= 0 && v < 24,
  clock: (v) => Number.isInteger(v) && v >= 0 && v < 4,
  rain: (v) => Number.isFinite(v) && v >= 40 && v <= 160,
  snow: (v) => Number.isFinite(v) && v >= 40 && v <= 200,
  wind: (v) => Number.isFinite(v) && v >= 0 && v <= 200,
  hail: (v) => Number.isInteger(v) && v >= 0 && v < 3,
  change: (v) => Number.isInteger(v) && v >= 0 && v < 3,
  boats: (v) => Number.isFinite(v) && v >= 0 && v <= 100,
  mend: (v) => Number.isInteger(v) && v >= 0 && v < 4
};
var OWNER_START = { season: "Summer", weather: "Clear", hour: 14, clock: 2, rain: 100, snow: 100, wind: 100, hail: 1, change: 1, boats: 100, mend: 2 };
var MEND = [0, 5, 10, 20];
var CHECKS = 12;
var RACE_CAPS = [2, 4, 6, 8];
var LOBBY_MS = 45e3;
var LAPS_MAX = 10;
var lazy = (f) => {
  let v;
  return () => v ||= f();
};
var mxPts = () => {
  const R = race();
  return Array.from({ length: Math.round(R.len / 5) }, (_, i) => {
    const p = R.P[Math.round(i * 5 / R.step) % R.N];
    return [p[0] + R.B.x, p[1] + R.B.z];
  });
};
var COURSES = {
  speedway: { name: "Lakeview Speedway", type: "Circuit race", place: "Lakeview Speedway", laps: 3, get: lazy(() => makeCourse(SPEED_PTS, 7)), grid: Array.from({ length: 10 }, (_, i) => ({ s: -7 - i * 7.4, lat: i % 2 ? 3.1 : -3.1 })) },
  downtown: { name: "Downtown Loop", type: "Street race", place: "Downtown Lakeview", laps: 2, get: lazy(() => makeCourse(streets([[600, 1090], [600, 1340], [320, 1340], [320, 940], [600, 940]], 17), 6.2)) },
  harbor: { name: "Harbor Run", type: "Street race", place: "Lakeshore Drive", laps: 2, get: lazy(() => makeCourse(streets([[600, 1240], [600, 1540], [40, 1540], [40, 1140], [600, 1140]], 17), 6.6)) },
  motocross: { name: "Hollow Creek MX", type: "Motocross race", place: "Hollow Creek MX", laps: 2, bike: 1, get: lazy(() => makeCourse(mxPts(), 5)), chute: 1, grid: Array.from({ length: 10 }, (_, i) => ({ u: 306, v: 322 + (i % 2 ? 1 : -1) * (0.8 + (i >> 1) * 1.6) })) },
  westside: { name: "Westside Grand Prix", type: "Street race", place: "Kinnick Ave", laps: 2, get: lazy(() => makeCourse(streets([[-360, 1240], [-360, 940], [40, 940], [40, 1540], [-360, 1540]], 17), 6.6)) }
};
var gridOf = (id) => COURSES[id].grid || Array.from({ length: 10 }, (_, i) => ({ s: -8 - i * 8, lat: i % 2 ? 2.7 : -2.7 }));
var PEOPLE = [
  // how a computer driver is: skill (share of the grip used), nerve (how late the brakes, how tight the gap), calm (how rarely a mistake), grudge (how hard others are fought)
  { id: "pro", label: "Skilled", k: 1, gas: 1, nerve: 0.55, slip: 0.01, grudge: 0.45, react: [0.14, 0.3] },
  { id: "hot", label: "Aggressive", k: 0.99, gas: 1, nerve: 1, slip: 0.03, grudge: 1, react: [0.12, 0.3] },
  { id: "new", label: "Inexperienced", k: 0.82, gas: 0.86, nerve: 0.25, slip: 0.055, grudge: 0.1, react: [0.45, 0.95] },
  { id: "wild", label: "Unpredictable", k: 0.95, gas: 1, nerve: 0.85, slip: 0.06, grudge: 0.7, react: [0.15, 0.7] },
  { id: "lax", label: "Careless", k: 0.9, gas: 0.95, nerve: 0.65, slip: 0.075, grudge: 0.35, react: [0.3, 0.9] },
  { id: "safe", label: "Careful", k: 0.9, gas: 0.94, nerve: 0.2, slip: 0.012, grudge: 0.15, react: [0.3, 0.5] }
];
var RACERS = ["R. Kowalski", "D. Okafor", "M. Lindqvist", "T. Alvarez", "J. Whitfield", "S. Nakamura", "C. Brandt", "L. Moreau", "P. Schultz", "A. Haddad", "K. Olsen", "B. Castellano"];
var BIKES = ["crf450r", "yz450f", "kx450", "ktm450", "rmz450"];
var RACE_CARS = ["c5", "supra", "r34", "rx7", "challenger", "p993", "m3e30", "gt500", "s13", "evo5", "nsx", "m3e46", "evo9", "e55", "srt10"];
var COATS = ["#c20d12", "#0d3fae", "#eceeed", "#ee5a08", "#0c7a38", "#5a1a9c", "#0c0d10", "#a4a8ad", "#6b7d2a", "#1a9fb0"];
var CARS = ["c5", "supra", "r34", "rx7", "challenger", "p993", "m3e30", "gt500", "s13", "evo5", "miata", "nsx", "m3e46", "evo9", "e55", "light92", "light04", "raptor", "srt10", "silverado", "tacoma", "jeep", "tahoe", "x5", "g500", "ssilv", "impala", "crf450r", "yz450f", "kx450", "ktm450", "rmz450", "regera", "m1abrams", "f16", "cessna"];
var ADMIN_CARS = ["regera", "m1abrams", "f16"];
var TANKS = ["m1abrams"];
var PLANES = ["f16", "cessna"];
var ADMIN_SLOTS = ["armor", "turret", "armfin", "rearx", "aerox"];
var ARMABLE = ["light92", "light04", "raptor", "srt10", "silverado", "tacoma", "ssilv", "jeep", "tahoe", "x5", "g500"];
var adminOnly = (id, cfg) => ADMIN_CARS.includes(id) || !!cfg && ADMIN_SLOTS.some((k) => k in cfg && cfg[k] !== "none" && cfg[k] !== "stock" && k !== "armfin") || !!cfg && Object.keys(cfg).some((k) => k !== "plateText" && /^adm/i.test(String(cfg[k])));
var GUN = { rate: 9, reach: 420, y: [-3.2, 3.2], p: [-0.3, 1] };
var SHELL = { gap: 1900, reach: 950 };
var cleanName = (s, max = 18, or = "Driver") => {
  s = String(s ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} _.'!&#+-]/gu, "").replace(/\s+/g, " ").trim().slice(0, max).trim();
  return s.length < 2 || /(f+u+c+k|s+h+i+t|n+i+g+g|f+a+g+g?o?t|c+u+n+t|r+e+t+a+r+d|n+a+z+i|h+i+t+l+e+r|r+a+p+e|p+e+n+i+s|v+a+g+i+n)/i.test(s.replace(/[^\p{L}\p{N}]/gu, "").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e")) ? or : s;
};
var ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var CODE_LEN = 6;
var cleanCode = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
var WHY = { plane: "Races are for cars and bikes. Switch vehicles in the garage first", name: "Pick a username first.", admin: "Only the frog account can use that.", full: "That server is full.", gone: "That server is no longer open.", code: "No server has that code. Check it and try again.", version: "The game has been updated. Reload the page to play online.", banned: "The owner removed you from this server.", slow: "Too many tries. Wait a minute and try again.", owner: "Only the owner of this server can change that.", many: "You already have a server open. Close it first.", busy: "There are too many servers open right now. Join one instead.", racefull: "That race is full.", bikes: "That race is for dirt bikes only. Switch to a dirt bike in the garage first.", racegone: "That race has already started.", raceon: "There is already a race on that course.", inrace: "You are already in a race.", bad: "That did not work. Try again.", dup: "You are already in this server from another window." };

// src/net/dragway.js
var DW = { x: 384, z: 186, len: 402.336, half: 9, lane: 4.4, run: 236, name: "Lakeview Dragway" };
var TREE = { step: 500, green: 1500 };
var DRAG_BOX = { x0: DW.x - 66, z0: DW.z - DW.len - DW.run - 34, x1: DW.x + 62, z1: 268 };
function winner(a, b) {
  if (!a || !b) return a || b;
  const bad = (q) => q.foul || q.dnf || q.crossed ? 1 : 0;
  if (bad(a) !== bad(b)) return bad(a) ? b : a;
  if (bad(a)) return null;
  return a.rt + a.et <= b.rt + b.et ? a : b;
}

// src/net/proto.js
var SIZE = 53;
var ENTRY = SIZE + 3;
var T_STATE = 1;
var T_WORLD = 2;
var T_BOTS = 3;
function unpack(D, o) {
  const s = { x: D.getFloat32(o, true), y: D.getFloat32(o + 4, true), z: D.getFloat32(o + 8, true), q: [], v: [], w: [], hub: [], om: [], slip: [] };
  for (let i = 0; i < 4; i++) s.q.push(D.getInt16(o + 12 + i * 2, true) / 32767);
  for (let i = 0; i < 3; i++) {
    s.v.push(D.getInt16(o + 20 + i * 2, true) / 50);
    s.w.push(D.getInt16(o + 26 + i * 2, true) / 500);
  }
  s.steer = D.getInt8(o + 32) / 100;
  s.gas = D.getUint8(o + 33) / 255;
  s.brake = D.getUint8(o + 34) / 255;
  s.rpm = D.getUint8(o + 35) * 50;
  s.f = D.getUint16(o + 36, true);
  for (let i = 0; i < 4; i++) {
    s.hub.push(D.getInt8(o + 38 + i) / 200);
    s.om.push(D.getInt8(o + 42 + i) * 2);
    s.slip.push(D.getUint8(o + 46 + i) / 12);
  }
  s.boost = D.getUint8(o + 50) / 5;
  s.mud = D.getUint8(o + 51) / 255;
  s.tp = D.getUint8(o + 52);
  return s;
}
var sane = (s) => [s.x, s.y, s.z, ...s.q].every(Number.isFinite) && Math.abs(s.x) < 9e3 && Math.abs(s.z) < 9e3 && s.y > -60 && s.y < 6e3 && Math.abs(Math.hypot(...s.q) - 1) < 0.1 && Math.hypot(...s.v) < 620;

// node_modules/three/build/three.module.js
var REVISION = "170";
var NeverDepth = 0;
var AlwaysDepth = 1;
var LessDepth = 2;
var LessEqualDepth = 3;
var EqualDepth = 4;
var GreaterEqualDepth = 5;
var GreaterDepth = 6;
var NotEqualDepth = 7;
var UVMapping = 300;
var RepeatWrapping = 1e3;
var ClampToEdgeWrapping = 1001;
var MirroredRepeatWrapping = 1002;
var LinearFilter = 1006;
var LinearMipmapLinearFilter = 1008;
var UnsignedByteType = 1009;
var RGBAFormat = 1023;
var InterpolateDiscrete = 2300;
var InterpolateLinear = 2301;
var InterpolateSmooth = 2302;
var ZeroCurvatureEnding = 2400;
var ZeroSlopeEnding = 2401;
var WrapAroundEnding = 2402;
var NoColorSpace = "";
var SRGBColorSpace = "srgb";
var LinearSRGBColorSpace = "srgb-linear";
var LinearTransfer = "linear";
var SRGBTransfer = "srgb";
var WebGLCoordinateSystem = 2e3;
var WebGPUCoordinateSystem = 2001;
var EventDispatcher = class {
  addEventListener(type, listener) {
    if (this._listeners === void 0) this._listeners = {};
    const listeners = this._listeners;
    if (listeners[type] === void 0) {
      listeners[type] = [];
    }
    if (listeners[type].indexOf(listener) === -1) {
      listeners[type].push(listener);
    }
  }
  hasEventListener(type, listener) {
    if (this._listeners === void 0) return false;
    const listeners = this._listeners;
    return listeners[type] !== void 0 && listeners[type].indexOf(listener) !== -1;
  }
  removeEventListener(type, listener) {
    if (this._listeners === void 0) return;
    const listeners = this._listeners;
    const listenerArray = listeners[type];
    if (listenerArray !== void 0) {
      const index = listenerArray.indexOf(listener);
      if (index !== -1) {
        listenerArray.splice(index, 1);
      }
    }
  }
  dispatchEvent(event) {
    if (this._listeners === void 0) return;
    const listeners = this._listeners;
    const listenerArray = listeners[event.type];
    if (listenerArray !== void 0) {
      event.target = this;
      const array = listenerArray.slice(0);
      for (let i = 0, l = array.length; i < l; i++) {
        array[i].call(this, event);
      }
      event.target = null;
    }
  }
};
var _lut = ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "0a", "0b", "0c", "0d", "0e", "0f", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "1a", "1b", "1c", "1d", "1e", "1f", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b", "2c", "2d", "2e", "2f", "30", "31", "32", "33", "34", "35", "36", "37", "38", "39", "3a", "3b", "3c", "3d", "3e", "3f", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d", "4e", "4f", "50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "5a", "5b", "5c", "5d", "5e", "5f", "60", "61", "62", "63", "64", "65", "66", "67", "68", "69", "6a", "6b", "6c", "6d", "6e", "6f", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "7a", "7b", "7c", "7d", "7e", "7f", "80", "81", "82", "83", "84", "85", "86", "87", "88", "89", "8a", "8b", "8c", "8d", "8e", "8f", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "9a", "9b", "9c", "9d", "9e", "9f", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "aa", "ab", "ac", "ad", "ae", "af", "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "ba", "bb", "bc", "bd", "be", "bf", "c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ca", "cb", "cc", "cd", "ce", "cf", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "da", "db", "dc", "dd", "de", "df", "e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "ea", "eb", "ec", "ed", "ee", "ef", "f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "fa", "fb", "fc", "fd", "fe", "ff"];
var DEG2RAD = Math.PI / 180;
var RAD2DEG = 180 / Math.PI;
function generateUUID() {
  const d0 = Math.random() * 4294967295 | 0;
  const d1 = Math.random() * 4294967295 | 0;
  const d2 = Math.random() * 4294967295 | 0;
  const d3 = Math.random() * 4294967295 | 0;
  const uuid = _lut[d0 & 255] + _lut[d0 >> 8 & 255] + _lut[d0 >> 16 & 255] + _lut[d0 >> 24 & 255] + "-" + _lut[d1 & 255] + _lut[d1 >> 8 & 255] + "-" + _lut[d1 >> 16 & 15 | 64] + _lut[d1 >> 24 & 255] + "-" + _lut[d2 & 63 | 128] + _lut[d2 >> 8 & 255] + "-" + _lut[d2 >> 16 & 255] + _lut[d2 >> 24 & 255] + _lut[d3 & 255] + _lut[d3 >> 8 & 255] + _lut[d3 >> 16 & 255] + _lut[d3 >> 24 & 255];
  return uuid.toLowerCase();
}
function clamp3(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function euclideanModulo(n, m) {
  return (n % m + m) % m;
}
function lerp3(x, y, t) {
  return (1 - t) * x + t * y;
}
var Vector2 = class _Vector2 {
  constructor(x = 0, y = 0) {
    _Vector2.prototype.isVector2 = true;
    this.x = x;
    this.y = y;
  }
  get width() {
    return this.x;
  }
  set width(value) {
    this.x = value;
  }
  get height() {
    return this.y;
  }
  set height(value) {
    this.y = value;
  }
  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
  setScalar(scalar) {
    this.x = scalar;
    this.y = scalar;
    return this;
  }
  setX(x) {
    this.x = x;
    return this;
  }
  setY(y) {
    this.y = y;
    return this;
  }
  setComponent(index, value) {
    switch (index) {
      case 0:
        this.x = value;
        break;
      case 1:
        this.y = value;
        break;
      default:
        throw new Error("index is out of range: " + index);
    }
    return this;
  }
  getComponent(index) {
    switch (index) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      default:
        throw new Error("index is out of range: " + index);
    }
  }
  clone() {
    return new this.constructor(this.x, this.y);
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    return this;
  }
  add(v) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }
  addScalar(s) {
    this.x += s;
    this.y += s;
    return this;
  }
  addVectors(a, b) {
    this.x = a.x + b.x;
    this.y = a.y + b.y;
    return this;
  }
  addScaledVector(v, s) {
    this.x += v.x * s;
    this.y += v.y * s;
    return this;
  }
  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }
  subScalar(s) {
    this.x -= s;
    this.y -= s;
    return this;
  }
  subVectors(a, b) {
    this.x = a.x - b.x;
    this.y = a.y - b.y;
    return this;
  }
  multiply(v) {
    this.x *= v.x;
    this.y *= v.y;
    return this;
  }
  multiplyScalar(scalar) {
    this.x *= scalar;
    this.y *= scalar;
    return this;
  }
  divide(v) {
    this.x /= v.x;
    this.y /= v.y;
    return this;
  }
  divideScalar(scalar) {
    return this.multiplyScalar(1 / scalar);
  }
  applyMatrix3(m) {
    const x = this.x, y = this.y;
    const e = m.elements;
    this.x = e[0] * x + e[3] * y + e[6];
    this.y = e[1] * x + e[4] * y + e[7];
    return this;
  }
  min(v) {
    this.x = Math.min(this.x, v.x);
    this.y = Math.min(this.y, v.y);
    return this;
  }
  max(v) {
    this.x = Math.max(this.x, v.x);
    this.y = Math.max(this.y, v.y);
    return this;
  }
  clamp(min, max) {
    this.x = Math.max(min.x, Math.min(max.x, this.x));
    this.y = Math.max(min.y, Math.min(max.y, this.y));
    return this;
  }
  clampScalar(minVal, maxVal) {
    this.x = Math.max(minVal, Math.min(maxVal, this.x));
    this.y = Math.max(minVal, Math.min(maxVal, this.y));
    return this;
  }
  clampLength(min, max) {
    const length = this.length();
    return this.divideScalar(length || 1).multiplyScalar(Math.max(min, Math.min(max, length)));
  }
  floor() {
    this.x = Math.floor(this.x);
    this.y = Math.floor(this.y);
    return this;
  }
  ceil() {
    this.x = Math.ceil(this.x);
    this.y = Math.ceil(this.y);
    return this;
  }
  round() {
    this.x = Math.round(this.x);
    this.y = Math.round(this.y);
    return this;
  }
  roundToZero() {
    this.x = Math.trunc(this.x);
    this.y = Math.trunc(this.y);
    return this;
  }
  negate() {
    this.x = -this.x;
    this.y = -this.y;
    return this;
  }
  dot(v) {
    return this.x * v.x + this.y * v.y;
  }
  cross(v) {
    return this.x * v.y - this.y * v.x;
  }
  lengthSq() {
    return this.x * this.x + this.y * this.y;
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y);
  }
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  angle() {
    const angle = Math.atan2(-this.y, -this.x) + Math.PI;
    return angle;
  }
  angleTo(v) {
    const denominator = Math.sqrt(this.lengthSq() * v.lengthSq());
    if (denominator === 0) return Math.PI / 2;
    const theta = this.dot(v) / denominator;
    return Math.acos(clamp3(theta, -1, 1));
  }
  distanceTo(v) {
    return Math.sqrt(this.distanceToSquared(v));
  }
  distanceToSquared(v) {
    const dx = this.x - v.x, dy = this.y - v.y;
    return dx * dx + dy * dy;
  }
  manhattanDistanceTo(v) {
    return Math.abs(this.x - v.x) + Math.abs(this.y - v.y);
  }
  setLength(length) {
    return this.normalize().multiplyScalar(length);
  }
  lerp(v, alpha) {
    this.x += (v.x - this.x) * alpha;
    this.y += (v.y - this.y) * alpha;
    return this;
  }
  lerpVectors(v1, v2, alpha) {
    this.x = v1.x + (v2.x - v1.x) * alpha;
    this.y = v1.y + (v2.y - v1.y) * alpha;
    return this;
  }
  equals(v) {
    return v.x === this.x && v.y === this.y;
  }
  fromArray(array, offset = 0) {
    this.x = array[offset];
    this.y = array[offset + 1];
    return this;
  }
  toArray(array = [], offset = 0) {
    array[offset] = this.x;
    array[offset + 1] = this.y;
    return array;
  }
  fromBufferAttribute(attribute, index) {
    this.x = attribute.getX(index);
    this.y = attribute.getY(index);
    return this;
  }
  rotateAround(center, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = this.x - center.x;
    const y = this.y - center.y;
    this.x = x * c - y * s + center.x;
    this.y = x * s + y * c + center.y;
    return this;
  }
  random() {
    this.x = Math.random();
    this.y = Math.random();
    return this;
  }
  *[Symbol.iterator]() {
    yield this.x;
    yield this.y;
  }
};
var Matrix3 = class _Matrix3 {
  constructor(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
    _Matrix3.prototype.isMatrix3 = true;
    this.elements = [
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1
    ];
    if (n11 !== void 0) {
      this.set(n11, n12, n13, n21, n22, n23, n31, n32, n33);
    }
  }
  set(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
    const te = this.elements;
    te[0] = n11;
    te[1] = n21;
    te[2] = n31;
    te[3] = n12;
    te[4] = n22;
    te[5] = n32;
    te[6] = n13;
    te[7] = n23;
    te[8] = n33;
    return this;
  }
  identity() {
    this.set(
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1
    );
    return this;
  }
  copy(m) {
    const te = this.elements;
    const me = m.elements;
    te[0] = me[0];
    te[1] = me[1];
    te[2] = me[2];
    te[3] = me[3];
    te[4] = me[4];
    te[5] = me[5];
    te[6] = me[6];
    te[7] = me[7];
    te[8] = me[8];
    return this;
  }
  extractBasis(xAxis, yAxis, zAxis) {
    xAxis.setFromMatrix3Column(this, 0);
    yAxis.setFromMatrix3Column(this, 1);
    zAxis.setFromMatrix3Column(this, 2);
    return this;
  }
  setFromMatrix4(m) {
    const me = m.elements;
    this.set(
      me[0],
      me[4],
      me[8],
      me[1],
      me[5],
      me[9],
      me[2],
      me[6],
      me[10]
    );
    return this;
  }
  multiply(m) {
    return this.multiplyMatrices(this, m);
  }
  premultiply(m) {
    return this.multiplyMatrices(m, this);
  }
  multiplyMatrices(a, b) {
    const ae = a.elements;
    const be = b.elements;
    const te = this.elements;
    const a11 = ae[0], a12 = ae[3], a13 = ae[6];
    const a21 = ae[1], a22 = ae[4], a23 = ae[7];
    const a31 = ae[2], a32 = ae[5], a33 = ae[8];
    const b11 = be[0], b12 = be[3], b13 = be[6];
    const b21 = be[1], b22 = be[4], b23 = be[7];
    const b31 = be[2], b32 = be[5], b33 = be[8];
    te[0] = a11 * b11 + a12 * b21 + a13 * b31;
    te[3] = a11 * b12 + a12 * b22 + a13 * b32;
    te[6] = a11 * b13 + a12 * b23 + a13 * b33;
    te[1] = a21 * b11 + a22 * b21 + a23 * b31;
    te[4] = a21 * b12 + a22 * b22 + a23 * b32;
    te[7] = a21 * b13 + a22 * b23 + a23 * b33;
    te[2] = a31 * b11 + a32 * b21 + a33 * b31;
    te[5] = a31 * b12 + a32 * b22 + a33 * b32;
    te[8] = a31 * b13 + a32 * b23 + a33 * b33;
    return this;
  }
  multiplyScalar(s) {
    const te = this.elements;
    te[0] *= s;
    te[3] *= s;
    te[6] *= s;
    te[1] *= s;
    te[4] *= s;
    te[7] *= s;
    te[2] *= s;
    te[5] *= s;
    te[8] *= s;
    return this;
  }
  determinant() {
    const te = this.elements;
    const a = te[0], b = te[1], c = te[2], d = te[3], e = te[4], f = te[5], g = te[6], h = te[7], i = te[8];
    return a * e * i - a * f * h - b * d * i + b * f * g + c * d * h - c * e * g;
  }
  invert() {
    const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n12 = te[3], n22 = te[4], n32 = te[5], n13 = te[6], n23 = te[7], n33 = te[8], t11 = n33 * n22 - n32 * n23, t12 = n32 * n13 - n33 * n12, t13 = n23 * n12 - n22 * n13, det = n11 * t11 + n21 * t12 + n31 * t13;
    if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
    const detInv = 1 / det;
    te[0] = t11 * detInv;
    te[1] = (n31 * n23 - n33 * n21) * detInv;
    te[2] = (n32 * n21 - n31 * n22) * detInv;
    te[3] = t12 * detInv;
    te[4] = (n33 * n11 - n31 * n13) * detInv;
    te[5] = (n31 * n12 - n32 * n11) * detInv;
    te[6] = t13 * detInv;
    te[7] = (n21 * n13 - n23 * n11) * detInv;
    te[8] = (n22 * n11 - n21 * n12) * detInv;
    return this;
  }
  transpose() {
    let tmp2;
    const m = this.elements;
    tmp2 = m[1];
    m[1] = m[3];
    m[3] = tmp2;
    tmp2 = m[2];
    m[2] = m[6];
    m[6] = tmp2;
    tmp2 = m[5];
    m[5] = m[7];
    m[7] = tmp2;
    return this;
  }
  getNormalMatrix(matrix4) {
    return this.setFromMatrix4(matrix4).invert().transpose();
  }
  transposeIntoArray(r) {
    const m = this.elements;
    r[0] = m[0];
    r[1] = m[3];
    r[2] = m[6];
    r[3] = m[1];
    r[4] = m[4];
    r[5] = m[7];
    r[6] = m[2];
    r[7] = m[5];
    r[8] = m[8];
    return this;
  }
  setUvTransform(tx, ty, sx, sy, rotation, cx, cy) {
    const c = Math.cos(rotation);
    const s = Math.sin(rotation);
    this.set(
      sx * c,
      sx * s,
      -sx * (c * cx + s * cy) + cx + tx,
      -sy * s,
      sy * c,
      -sy * (-s * cx + c * cy) + cy + ty,
      0,
      0,
      1
    );
    return this;
  }
  //
  scale(sx, sy) {
    this.premultiply(_m3.makeScale(sx, sy));
    return this;
  }
  rotate(theta) {
    this.premultiply(_m3.makeRotation(-theta));
    return this;
  }
  translate(tx, ty) {
    this.premultiply(_m3.makeTranslation(tx, ty));
    return this;
  }
  // for 2D Transforms
  makeTranslation(x, y) {
    if (x.isVector2) {
      this.set(
        1,
        0,
        x.x,
        0,
        1,
        x.y,
        0,
        0,
        1
      );
    } else {
      this.set(
        1,
        0,
        x,
        0,
        1,
        y,
        0,
        0,
        1
      );
    }
    return this;
  }
  makeRotation(theta) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    this.set(
      c,
      -s,
      0,
      s,
      c,
      0,
      0,
      0,
      1
    );
    return this;
  }
  makeScale(x, y) {
    this.set(
      x,
      0,
      0,
      0,
      y,
      0,
      0,
      0,
      1
    );
    return this;
  }
  //
  equals(matrix) {
    const te = this.elements;
    const me = matrix.elements;
    for (let i = 0; i < 9; i++) {
      if (te[i] !== me[i]) return false;
    }
    return true;
  }
  fromArray(array, offset = 0) {
    for (let i = 0; i < 9; i++) {
      this.elements[i] = array[i + offset];
    }
    return this;
  }
  toArray(array = [], offset = 0) {
    const te = this.elements;
    array[offset] = te[0];
    array[offset + 1] = te[1];
    array[offset + 2] = te[2];
    array[offset + 3] = te[3];
    array[offset + 4] = te[4];
    array[offset + 5] = te[5];
    array[offset + 6] = te[6];
    array[offset + 7] = te[7];
    array[offset + 8] = te[8];
    return array;
  }
  clone() {
    return new this.constructor().fromArray(this.elements);
  }
};
var _m3 = /* @__PURE__ */ new Matrix3();
function createElementNS(name) {
  return document.createElementNS("http://www.w3.org/1999/xhtml", name);
}
var ColorManagement = {
  enabled: true,
  workingColorSpace: LinearSRGBColorSpace,
  /**
   * Implementations of supported color spaces.
   *
   * Required:
   *	- primaries: chromaticity coordinates [ rx ry gx gy bx by ]
   *	- whitePoint: reference white [ x y ]
   *	- transfer: transfer function (pre-defined)
   *	- toXYZ: Matrix3 RGB to XYZ transform
   *	- fromXYZ: Matrix3 XYZ to RGB transform
   *	- luminanceCoefficients: RGB luminance coefficients
   *
   * Optional:
   *  - outputColorSpaceConfig: { drawingBufferColorSpace: ColorSpace }
   *  - workingColorSpaceConfig: { unpackColorSpace: ColorSpace }
   *
   * Reference:
   * - https://www.russellcottrell.com/photo/matrixCalculator.htm
   */
  spaces: {},
  convert: function(color, sourceColorSpace, targetColorSpace) {
    if (this.enabled === false || sourceColorSpace === targetColorSpace || !sourceColorSpace || !targetColorSpace) {
      return color;
    }
    if (this.spaces[sourceColorSpace].transfer === SRGBTransfer) {
      color.r = SRGBToLinear(color.r);
      color.g = SRGBToLinear(color.g);
      color.b = SRGBToLinear(color.b);
    }
    if (this.spaces[sourceColorSpace].primaries !== this.spaces[targetColorSpace].primaries) {
      color.applyMatrix3(this.spaces[sourceColorSpace].toXYZ);
      color.applyMatrix3(this.spaces[targetColorSpace].fromXYZ);
    }
    if (this.spaces[targetColorSpace].transfer === SRGBTransfer) {
      color.r = LinearToSRGB(color.r);
      color.g = LinearToSRGB(color.g);
      color.b = LinearToSRGB(color.b);
    }
    return color;
  },
  fromWorkingColorSpace: function(color, targetColorSpace) {
    return this.convert(color, this.workingColorSpace, targetColorSpace);
  },
  toWorkingColorSpace: function(color, sourceColorSpace) {
    return this.convert(color, sourceColorSpace, this.workingColorSpace);
  },
  getPrimaries: function(colorSpace) {
    return this.spaces[colorSpace].primaries;
  },
  getTransfer: function(colorSpace) {
    if (colorSpace === NoColorSpace) return LinearTransfer;
    return this.spaces[colorSpace].transfer;
  },
  getLuminanceCoefficients: function(target, colorSpace = this.workingColorSpace) {
    return target.fromArray(this.spaces[colorSpace].luminanceCoefficients);
  },
  define: function(colorSpaces) {
    Object.assign(this.spaces, colorSpaces);
  },
  // Internal APIs
  _getMatrix: function(targetMatrix, sourceColorSpace, targetColorSpace) {
    return targetMatrix.copy(this.spaces[sourceColorSpace].toXYZ).multiply(this.spaces[targetColorSpace].fromXYZ);
  },
  _getDrawingBufferColorSpace: function(colorSpace) {
    return this.spaces[colorSpace].outputColorSpaceConfig.drawingBufferColorSpace;
  },
  _getUnpackColorSpace: function(colorSpace = this.workingColorSpace) {
    return this.spaces[colorSpace].workingColorSpaceConfig.unpackColorSpace;
  }
};
function SRGBToLinear(c) {
  return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
}
function LinearToSRGB(c) {
  return c < 31308e-7 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055;
}
var REC709_PRIMARIES = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06];
var REC709_LUMINANCE_COEFFICIENTS = [0.2126, 0.7152, 0.0722];
var D65 = [0.3127, 0.329];
var LINEAR_REC709_TO_XYZ = /* @__PURE__ */ new Matrix3().set(
  0.4123908,
  0.3575843,
  0.1804808,
  0.212639,
  0.7151687,
  0.0721923,
  0.0193308,
  0.1191948,
  0.9505322
);
var XYZ_TO_LINEAR_REC709 = /* @__PURE__ */ new Matrix3().set(
  3.2409699,
  -1.5373832,
  -0.4986108,
  -0.9692436,
  1.8759675,
  0.0415551,
  0.0556301,
  -0.203977,
  1.0569715
);
ColorManagement.define({
  [LinearSRGBColorSpace]: {
    primaries: REC709_PRIMARIES,
    whitePoint: D65,
    transfer: LinearTransfer,
    toXYZ: LINEAR_REC709_TO_XYZ,
    fromXYZ: XYZ_TO_LINEAR_REC709,
    luminanceCoefficients: REC709_LUMINANCE_COEFFICIENTS,
    workingColorSpaceConfig: { unpackColorSpace: SRGBColorSpace },
    outputColorSpaceConfig: { drawingBufferColorSpace: SRGBColorSpace }
  },
  [SRGBColorSpace]: {
    primaries: REC709_PRIMARIES,
    whitePoint: D65,
    transfer: SRGBTransfer,
    toXYZ: LINEAR_REC709_TO_XYZ,
    fromXYZ: XYZ_TO_LINEAR_REC709,
    luminanceCoefficients: REC709_LUMINANCE_COEFFICIENTS,
    outputColorSpaceConfig: { drawingBufferColorSpace: SRGBColorSpace }
  }
});
var _canvas;
var ImageUtils = class {
  static getDataURL(image) {
    if (/^data:/i.test(image.src)) {
      return image.src;
    }
    if (typeof HTMLCanvasElement === "undefined") {
      return image.src;
    }
    let canvas;
    if (image instanceof HTMLCanvasElement) {
      canvas = image;
    } else {
      if (_canvas === void 0) _canvas = createElementNS("canvas");
      _canvas.width = image.width;
      _canvas.height = image.height;
      const context = _canvas.getContext("2d");
      if (image instanceof ImageData) {
        context.putImageData(image, 0, 0);
      } else {
        context.drawImage(image, 0, 0, image.width, image.height);
      }
      canvas = _canvas;
    }
    if (canvas.width > 2048 || canvas.height > 2048) {
      console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons", image);
      return canvas.toDataURL("image/jpeg", 0.6);
    } else {
      return canvas.toDataURL("image/png");
    }
  }
  static sRGBToLinear(image) {
    if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement || typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement || typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) {
      const canvas = createElementNS("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, image.width, image.height);
      const imageData = context.getImageData(0, 0, image.width, image.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i++) {
        data[i] = SRGBToLinear(data[i] / 255) * 255;
      }
      context.putImageData(imageData, 0, 0);
      return canvas;
    } else if (image.data) {
      const data = image.data.slice(0);
      for (let i = 0; i < data.length; i++) {
        if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) {
          data[i] = Math.floor(SRGBToLinear(data[i] / 255) * 255);
        } else {
          data[i] = SRGBToLinear(data[i]);
        }
      }
      return {
        data,
        width: image.width,
        height: image.height
      };
    } else {
      console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.");
      return image;
    }
  }
};
var _sourceId = 0;
var Source = class {
  constructor(data = null) {
    this.isSource = true;
    Object.defineProperty(this, "id", { value: _sourceId++ });
    this.uuid = generateUUID();
    this.data = data;
    this.dataReady = true;
    this.version = 0;
  }
  set needsUpdate(value) {
    if (value === true) this.version++;
  }
  toJSON(meta) {
    const isRootObject = meta === void 0 || typeof meta === "string";
    if (!isRootObject && meta.images[this.uuid] !== void 0) {
      return meta.images[this.uuid];
    }
    const output = {
      uuid: this.uuid,
      url: ""
    };
    const data = this.data;
    if (data !== null) {
      let url;
      if (Array.isArray(data)) {
        url = [];
        for (let i = 0, l = data.length; i < l; i++) {
          if (data[i].isDataTexture) {
            url.push(serializeImage(data[i].image));
          } else {
            url.push(serializeImage(data[i]));
          }
        }
      } else {
        url = serializeImage(data);
      }
      output.url = url;
    }
    if (!isRootObject) {
      meta.images[this.uuid] = output;
    }
    return output;
  }
};
function serializeImage(image) {
  if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement || typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement || typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) {
    return ImageUtils.getDataURL(image);
  } else {
    if (image.data) {
      return {
        data: Array.from(image.data),
        width: image.width,
        height: image.height,
        type: image.data.constructor.name
      };
    } else {
      console.warn("THREE.Texture: Unable to serialize Texture.");
      return {};
    }
  }
}
var _textureId = 0;
var Texture = class _Texture extends EventDispatcher {
  constructor(image = _Texture.DEFAULT_IMAGE, mapping = _Texture.DEFAULT_MAPPING, wrapS = ClampToEdgeWrapping, wrapT = ClampToEdgeWrapping, magFilter = LinearFilter, minFilter = LinearMipmapLinearFilter, format = RGBAFormat, type = UnsignedByteType, anisotropy = _Texture.DEFAULT_ANISOTROPY, colorSpace = NoColorSpace) {
    super();
    this.isTexture = true;
    Object.defineProperty(this, "id", { value: _textureId++ });
    this.uuid = generateUUID();
    this.name = "";
    this.source = new Source(image);
    this.mipmaps = [];
    this.mapping = mapping;
    this.channel = 0;
    this.wrapS = wrapS;
    this.wrapT = wrapT;
    this.magFilter = magFilter;
    this.minFilter = minFilter;
    this.anisotropy = anisotropy;
    this.format = format;
    this.internalFormat = null;
    this.type = type;
    this.offset = new Vector2(0, 0);
    this.repeat = new Vector2(1, 1);
    this.center = new Vector2(0, 0);
    this.rotation = 0;
    this.matrixAutoUpdate = true;
    this.matrix = new Matrix3();
    this.generateMipmaps = true;
    this.premultiplyAlpha = false;
    this.flipY = true;
    this.unpackAlignment = 4;
    this.colorSpace = colorSpace;
    this.userData = {};
    this.version = 0;
    this.onUpdate = null;
    this.isRenderTargetTexture = false;
    this.pmremVersion = 0;
  }
  get image() {
    return this.source.data;
  }
  set image(value = null) {
    this.source.data = value;
  }
  updateMatrix() {
    this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(source) {
    this.name = source.name;
    this.source = source.source;
    this.mipmaps = source.mipmaps.slice(0);
    this.mapping = source.mapping;
    this.channel = source.channel;
    this.wrapS = source.wrapS;
    this.wrapT = source.wrapT;
    this.magFilter = source.magFilter;
    this.minFilter = source.minFilter;
    this.anisotropy = source.anisotropy;
    this.format = source.format;
    this.internalFormat = source.internalFormat;
    this.type = source.type;
    this.offset.copy(source.offset);
    this.repeat.copy(source.repeat);
    this.center.copy(source.center);
    this.rotation = source.rotation;
    this.matrixAutoUpdate = source.matrixAutoUpdate;
    this.matrix.copy(source.matrix);
    this.generateMipmaps = source.generateMipmaps;
    this.premultiplyAlpha = source.premultiplyAlpha;
    this.flipY = source.flipY;
    this.unpackAlignment = source.unpackAlignment;
    this.colorSpace = source.colorSpace;
    this.userData = JSON.parse(JSON.stringify(source.userData));
    this.needsUpdate = true;
    return this;
  }
  toJSON(meta) {
    const isRootObject = meta === void 0 || typeof meta === "string";
    if (!isRootObject && meta.textures[this.uuid] !== void 0) {
      return meta.textures[this.uuid];
    }
    const output = {
      metadata: {
        version: 4.6,
        type: "Texture",
        generator: "Texture.toJSON"
      },
      uuid: this.uuid,
      name: this.name,
      image: this.source.toJSON(meta).uuid,
      mapping: this.mapping,
      channel: this.channel,
      repeat: [this.repeat.x, this.repeat.y],
      offset: [this.offset.x, this.offset.y],
      center: [this.center.x, this.center.y],
      rotation: this.rotation,
      wrap: [this.wrapS, this.wrapT],
      format: this.format,
      internalFormat: this.internalFormat,
      type: this.type,
      colorSpace: this.colorSpace,
      minFilter: this.minFilter,
      magFilter: this.magFilter,
      anisotropy: this.anisotropy,
      flipY: this.flipY,
      generateMipmaps: this.generateMipmaps,
      premultiplyAlpha: this.premultiplyAlpha,
      unpackAlignment: this.unpackAlignment
    };
    if (Object.keys(this.userData).length > 0) output.userData = this.userData;
    if (!isRootObject) {
      meta.textures[this.uuid] = output;
    }
    return output;
  }
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
  transformUv(uv) {
    if (this.mapping !== UVMapping) return uv;
    uv.applyMatrix3(this.matrix);
    if (uv.x < 0 || uv.x > 1) {
      switch (this.wrapS) {
        case RepeatWrapping:
          uv.x = uv.x - Math.floor(uv.x);
          break;
        case ClampToEdgeWrapping:
          uv.x = uv.x < 0 ? 0 : 1;
          break;
        case MirroredRepeatWrapping:
          if (Math.abs(Math.floor(uv.x) % 2) === 1) {
            uv.x = Math.ceil(uv.x) - uv.x;
          } else {
            uv.x = uv.x - Math.floor(uv.x);
          }
          break;
      }
    }
    if (uv.y < 0 || uv.y > 1) {
      switch (this.wrapT) {
        case RepeatWrapping:
          uv.y = uv.y - Math.floor(uv.y);
          break;
        case ClampToEdgeWrapping:
          uv.y = uv.y < 0 ? 0 : 1;
          break;
        case MirroredRepeatWrapping:
          if (Math.abs(Math.floor(uv.y) % 2) === 1) {
            uv.y = Math.ceil(uv.y) - uv.y;
          } else {
            uv.y = uv.y - Math.floor(uv.y);
          }
          break;
      }
    }
    if (this.flipY) {
      uv.y = 1 - uv.y;
    }
    return uv;
  }
  set needsUpdate(value) {
    if (value === true) {
      this.version++;
      this.source.needsUpdate = true;
    }
  }
  set needsPMREMUpdate(value) {
    if (value === true) {
      this.pmremVersion++;
    }
  }
};
Texture.DEFAULT_IMAGE = null;
Texture.DEFAULT_MAPPING = UVMapping;
Texture.DEFAULT_ANISOTROPY = 1;
var Quaternion = class {
  constructor(x = 0, y = 0, z2 = 0, w = 1) {
    this.isQuaternion = true;
    this._x = x;
    this._y = y;
    this._z = z2;
    this._w = w;
  }
  static slerpFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1, t) {
    let x02 = src0[srcOffset0 + 0], y0 = src0[srcOffset0 + 1], z0 = src0[srcOffset0 + 2], w0 = src0[srcOffset0 + 3];
    const x12 = src1[srcOffset1 + 0], y1 = src1[srcOffset1 + 1], z1 = src1[srcOffset1 + 2], w1 = src1[srcOffset1 + 3];
    if (t === 0) {
      dst[dstOffset + 0] = x02;
      dst[dstOffset + 1] = y0;
      dst[dstOffset + 2] = z0;
      dst[dstOffset + 3] = w0;
      return;
    }
    if (t === 1) {
      dst[dstOffset + 0] = x12;
      dst[dstOffset + 1] = y1;
      dst[dstOffset + 2] = z1;
      dst[dstOffset + 3] = w1;
      return;
    }
    if (w0 !== w1 || x02 !== x12 || y0 !== y1 || z0 !== z1) {
      let s = 1 - t;
      const cos = x02 * x12 + y0 * y1 + z0 * z1 + w0 * w1, dir = cos >= 0 ? 1 : -1, sqrSin = 1 - cos * cos;
      if (sqrSin > Number.EPSILON) {
        const sin = Math.sqrt(sqrSin), len2 = Math.atan2(sin, cos * dir);
        s = Math.sin(s * len2) / sin;
        t = Math.sin(t * len2) / sin;
      }
      const tDir = t * dir;
      x02 = x02 * s + x12 * tDir;
      y0 = y0 * s + y1 * tDir;
      z0 = z0 * s + z1 * tDir;
      w0 = w0 * s + w1 * tDir;
      if (s === 1 - t) {
        const f = 1 / Math.sqrt(x02 * x02 + y0 * y0 + z0 * z0 + w0 * w0);
        x02 *= f;
        y0 *= f;
        z0 *= f;
        w0 *= f;
      }
    }
    dst[dstOffset] = x02;
    dst[dstOffset + 1] = y0;
    dst[dstOffset + 2] = z0;
    dst[dstOffset + 3] = w0;
  }
  static multiplyQuaternionsFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1) {
    const x02 = src0[srcOffset0];
    const y0 = src0[srcOffset0 + 1];
    const z0 = src0[srcOffset0 + 2];
    const w0 = src0[srcOffset0 + 3];
    const x12 = src1[srcOffset1];
    const y1 = src1[srcOffset1 + 1];
    const z1 = src1[srcOffset1 + 2];
    const w1 = src1[srcOffset1 + 3];
    dst[dstOffset] = x02 * w1 + w0 * x12 + y0 * z1 - z0 * y1;
    dst[dstOffset + 1] = y0 * w1 + w0 * y1 + z0 * x12 - x02 * z1;
    dst[dstOffset + 2] = z0 * w1 + w0 * z1 + x02 * y1 - y0 * x12;
    dst[dstOffset + 3] = w0 * w1 - x02 * x12 - y0 * y1 - z0 * z1;
    return dst;
  }
  get x() {
    return this._x;
  }
  set x(value) {
    this._x = value;
    this._onChangeCallback();
  }
  get y() {
    return this._y;
  }
  set y(value) {
    this._y = value;
    this._onChangeCallback();
  }
  get z() {
    return this._z;
  }
  set z(value) {
    this._z = value;
    this._onChangeCallback();
  }
  get w() {
    return this._w;
  }
  set w(value) {
    this._w = value;
    this._onChangeCallback();
  }
  set(x, y, z2, w) {
    this._x = x;
    this._y = y;
    this._z = z2;
    this._w = w;
    this._onChangeCallback();
    return this;
  }
  clone() {
    return new this.constructor(this._x, this._y, this._z, this._w);
  }
  copy(quaternion) {
    this._x = quaternion.x;
    this._y = quaternion.y;
    this._z = quaternion.z;
    this._w = quaternion.w;
    this._onChangeCallback();
    return this;
  }
  setFromEuler(euler, update = true) {
    const x = euler._x, y = euler._y, z2 = euler._z, order = euler._order;
    const cos = Math.cos;
    const sin = Math.sin;
    const c1 = cos(x / 2);
    const c2 = cos(y / 2);
    const c3 = cos(z2 / 2);
    const s1 = sin(x / 2);
    const s2 = sin(y / 2);
    const s3 = sin(z2 / 2);
    switch (order) {
      case "XYZ":
        this._x = s1 * c2 * c3 + c1 * s2 * s3;
        this._y = c1 * s2 * c3 - s1 * c2 * s3;
        this._z = c1 * c2 * s3 + s1 * s2 * c3;
        this._w = c1 * c2 * c3 - s1 * s2 * s3;
        break;
      case "YXZ":
        this._x = s1 * c2 * c3 + c1 * s2 * s3;
        this._y = c1 * s2 * c3 - s1 * c2 * s3;
        this._z = c1 * c2 * s3 - s1 * s2 * c3;
        this._w = c1 * c2 * c3 + s1 * s2 * s3;
        break;
      case "ZXY":
        this._x = s1 * c2 * c3 - c1 * s2 * s3;
        this._y = c1 * s2 * c3 + s1 * c2 * s3;
        this._z = c1 * c2 * s3 + s1 * s2 * c3;
        this._w = c1 * c2 * c3 - s1 * s2 * s3;
        break;
      case "ZYX":
        this._x = s1 * c2 * c3 - c1 * s2 * s3;
        this._y = c1 * s2 * c3 + s1 * c2 * s3;
        this._z = c1 * c2 * s3 - s1 * s2 * c3;
        this._w = c1 * c2 * c3 + s1 * s2 * s3;
        break;
      case "YZX":
        this._x = s1 * c2 * c3 + c1 * s2 * s3;
        this._y = c1 * s2 * c3 + s1 * c2 * s3;
        this._z = c1 * c2 * s3 - s1 * s2 * c3;
        this._w = c1 * c2 * c3 - s1 * s2 * s3;
        break;
      case "XZY":
        this._x = s1 * c2 * c3 - c1 * s2 * s3;
        this._y = c1 * s2 * c3 - s1 * c2 * s3;
        this._z = c1 * c2 * s3 + s1 * s2 * c3;
        this._w = c1 * c2 * c3 + s1 * s2 * s3;
        break;
      default:
        console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: " + order);
    }
    if (update === true) this._onChangeCallback();
    return this;
  }
  setFromAxisAngle(axis, angle) {
    const halfAngle = angle / 2, s = Math.sin(halfAngle);
    this._x = axis.x * s;
    this._y = axis.y * s;
    this._z = axis.z * s;
    this._w = Math.cos(halfAngle);
    this._onChangeCallback();
    return this;
  }
  setFromRotationMatrix(m) {
    const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], trace = m11 + m22 + m33;
    if (trace > 0) {
      const s = 0.5 / Math.sqrt(trace + 1);
      this._w = 0.25 / s;
      this._x = (m32 - m23) * s;
      this._y = (m13 - m31) * s;
      this._z = (m21 - m12) * s;
    } else if (m11 > m22 && m11 > m33) {
      const s = 2 * Math.sqrt(1 + m11 - m22 - m33);
      this._w = (m32 - m23) / s;
      this._x = 0.25 * s;
      this._y = (m12 + m21) / s;
      this._z = (m13 + m31) / s;
    } else if (m22 > m33) {
      const s = 2 * Math.sqrt(1 + m22 - m11 - m33);
      this._w = (m13 - m31) / s;
      this._x = (m12 + m21) / s;
      this._y = 0.25 * s;
      this._z = (m23 + m32) / s;
    } else {
      const s = 2 * Math.sqrt(1 + m33 - m11 - m22);
      this._w = (m21 - m12) / s;
      this._x = (m13 + m31) / s;
      this._y = (m23 + m32) / s;
      this._z = 0.25 * s;
    }
    this._onChangeCallback();
    return this;
  }
  setFromUnitVectors(vFrom, vTo) {
    let r = vFrom.dot(vTo) + 1;
    if (r < Number.EPSILON) {
      r = 0;
      if (Math.abs(vFrom.x) > Math.abs(vFrom.z)) {
        this._x = -vFrom.y;
        this._y = vFrom.x;
        this._z = 0;
        this._w = r;
      } else {
        this._x = 0;
        this._y = -vFrom.z;
        this._z = vFrom.y;
        this._w = r;
      }
    } else {
      this._x = vFrom.y * vTo.z - vFrom.z * vTo.y;
      this._y = vFrom.z * vTo.x - vFrom.x * vTo.z;
      this._z = vFrom.x * vTo.y - vFrom.y * vTo.x;
      this._w = r;
    }
    return this.normalize();
  }
  angleTo(q) {
    return 2 * Math.acos(Math.abs(clamp3(this.dot(q), -1, 1)));
  }
  rotateTowards(q, step) {
    const angle = this.angleTo(q);
    if (angle === 0) return this;
    const t = Math.min(1, step / angle);
    this.slerp(q, t);
    return this;
  }
  identity() {
    return this.set(0, 0, 0, 1);
  }
  invert() {
    return this.conjugate();
  }
  conjugate() {
    this._x *= -1;
    this._y *= -1;
    this._z *= -1;
    this._onChangeCallback();
    return this;
  }
  dot(v) {
    return this._x * v._x + this._y * v._y + this._z * v._z + this._w * v._w;
  }
  lengthSq() {
    return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
  }
  length() {
    return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
  }
  normalize() {
    let l = this.length();
    if (l === 0) {
      this._x = 0;
      this._y = 0;
      this._z = 0;
      this._w = 1;
    } else {
      l = 1 / l;
      this._x = this._x * l;
      this._y = this._y * l;
      this._z = this._z * l;
      this._w = this._w * l;
    }
    this._onChangeCallback();
    return this;
  }
  multiply(q) {
    return this.multiplyQuaternions(this, q);
  }
  premultiply(q) {
    return this.multiplyQuaternions(q, this);
  }
  multiplyQuaternions(a, b) {
    const qax = a._x, qay = a._y, qaz = a._z, qaw = a._w;
    const qbx = b._x, qby = b._y, qbz = b._z, qbw = b._w;
    this._x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
    this._y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
    this._z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
    this._w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;
    this._onChangeCallback();
    return this;
  }
  slerp(qb, t) {
    if (t === 0) return this;
    if (t === 1) return this.copy(qb);
    const x = this._x, y = this._y, z2 = this._z, w = this._w;
    let cosHalfTheta = w * qb._w + x * qb._x + y * qb._y + z2 * qb._z;
    if (cosHalfTheta < 0) {
      this._w = -qb._w;
      this._x = -qb._x;
      this._y = -qb._y;
      this._z = -qb._z;
      cosHalfTheta = -cosHalfTheta;
    } else {
      this.copy(qb);
    }
    if (cosHalfTheta >= 1) {
      this._w = w;
      this._x = x;
      this._y = y;
      this._z = z2;
      return this;
    }
    const sqrSinHalfTheta = 1 - cosHalfTheta * cosHalfTheta;
    if (sqrSinHalfTheta <= Number.EPSILON) {
      const s = 1 - t;
      this._w = s * w + t * this._w;
      this._x = s * x + t * this._x;
      this._y = s * y + t * this._y;
      this._z = s * z2 + t * this._z;
      this.normalize();
      return this;
    }
    const sinHalfTheta = Math.sqrt(sqrSinHalfTheta);
    const halfTheta = Math.atan2(sinHalfTheta, cosHalfTheta);
    const ratioA = Math.sin((1 - t) * halfTheta) / sinHalfTheta, ratioB = Math.sin(t * halfTheta) / sinHalfTheta;
    this._w = w * ratioA + this._w * ratioB;
    this._x = x * ratioA + this._x * ratioB;
    this._y = y * ratioA + this._y * ratioB;
    this._z = z2 * ratioA + this._z * ratioB;
    this._onChangeCallback();
    return this;
  }
  slerpQuaternions(qa, qb, t) {
    return this.copy(qa).slerp(qb, t);
  }
  random() {
    const theta1 = 2 * Math.PI * Math.random();
    const theta2 = 2 * Math.PI * Math.random();
    const x02 = Math.random();
    const r1 = Math.sqrt(1 - x02);
    const r2 = Math.sqrt(x02);
    return this.set(
      r1 * Math.sin(theta1),
      r1 * Math.cos(theta1),
      r2 * Math.sin(theta2),
      r2 * Math.cos(theta2)
    );
  }
  equals(quaternion) {
    return quaternion._x === this._x && quaternion._y === this._y && quaternion._z === this._z && quaternion._w === this._w;
  }
  fromArray(array, offset = 0) {
    this._x = array[offset];
    this._y = array[offset + 1];
    this._z = array[offset + 2];
    this._w = array[offset + 3];
    this._onChangeCallback();
    return this;
  }
  toArray(array = [], offset = 0) {
    array[offset] = this._x;
    array[offset + 1] = this._y;
    array[offset + 2] = this._z;
    array[offset + 3] = this._w;
    return array;
  }
  fromBufferAttribute(attribute, index) {
    this._x = attribute.getX(index);
    this._y = attribute.getY(index);
    this._z = attribute.getZ(index);
    this._w = attribute.getW(index);
    this._onChangeCallback();
    return this;
  }
  toJSON() {
    return this.toArray();
  }
  _onChange(callback) {
    this._onChangeCallback = callback;
    return this;
  }
  _onChangeCallback() {
  }
  *[Symbol.iterator]() {
    yield this._x;
    yield this._y;
    yield this._z;
    yield this._w;
  }
};
var Vector3 = class _Vector3 {
  constructor(x = 0, y = 0, z2 = 0) {
    _Vector3.prototype.isVector3 = true;
    this.x = x;
    this.y = y;
    this.z = z2;
  }
  set(x, y, z2) {
    if (z2 === void 0) z2 = this.z;
    this.x = x;
    this.y = y;
    this.z = z2;
    return this;
  }
  setScalar(scalar) {
    this.x = scalar;
    this.y = scalar;
    this.z = scalar;
    return this;
  }
  setX(x) {
    this.x = x;
    return this;
  }
  setY(y) {
    this.y = y;
    return this;
  }
  setZ(z2) {
    this.z = z2;
    return this;
  }
  setComponent(index, value) {
    switch (index) {
      case 0:
        this.x = value;
        break;
      case 1:
        this.y = value;
        break;
      case 2:
        this.z = value;
        break;
      default:
        throw new Error("index is out of range: " + index);
    }
    return this;
  }
  getComponent(index) {
    switch (index) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      case 2:
        return this.z;
      default:
        throw new Error("index is out of range: " + index);
    }
  }
  clone() {
    return new this.constructor(this.x, this.y, this.z);
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  add(v) {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }
  addScalar(s) {
    this.x += s;
    this.y += s;
    this.z += s;
    return this;
  }
  addVectors(a, b) {
    this.x = a.x + b.x;
    this.y = a.y + b.y;
    this.z = a.z + b.z;
    return this;
  }
  addScaledVector(v, s) {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }
  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }
  subScalar(s) {
    this.x -= s;
    this.y -= s;
    this.z -= s;
    return this;
  }
  subVectors(a, b) {
    this.x = a.x - b.x;
    this.y = a.y - b.y;
    this.z = a.z - b.z;
    return this;
  }
  multiply(v) {
    this.x *= v.x;
    this.y *= v.y;
    this.z *= v.z;
    return this;
  }
  multiplyScalar(scalar) {
    this.x *= scalar;
    this.y *= scalar;
    this.z *= scalar;
    return this;
  }
  multiplyVectors(a, b) {
    this.x = a.x * b.x;
    this.y = a.y * b.y;
    this.z = a.z * b.z;
    return this;
  }
  applyEuler(euler) {
    return this.applyQuaternion(_quaternion$4.setFromEuler(euler));
  }
  applyAxisAngle(axis, angle) {
    return this.applyQuaternion(_quaternion$4.setFromAxisAngle(axis, angle));
  }
  applyMatrix3(m) {
    const x = this.x, y = this.y, z2 = this.z;
    const e = m.elements;
    this.x = e[0] * x + e[3] * y + e[6] * z2;
    this.y = e[1] * x + e[4] * y + e[7] * z2;
    this.z = e[2] * x + e[5] * y + e[8] * z2;
    return this;
  }
  applyNormalMatrix(m) {
    return this.applyMatrix3(m).normalize();
  }
  applyMatrix4(m) {
    const x = this.x, y = this.y, z2 = this.z;
    const e = m.elements;
    const w = 1 / (e[3] * x + e[7] * y + e[11] * z2 + e[15]);
    this.x = (e[0] * x + e[4] * y + e[8] * z2 + e[12]) * w;
    this.y = (e[1] * x + e[5] * y + e[9] * z2 + e[13]) * w;
    this.z = (e[2] * x + e[6] * y + e[10] * z2 + e[14]) * w;
    return this;
  }
  applyQuaternion(q) {
    const vx = this.x, vy = this.y, vz = this.z;
    const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    const tx = 2 * (qy * vz - qz * vy);
    const ty = 2 * (qz * vx - qx * vz);
    const tz = 2 * (qx * vy - qy * vx);
    this.x = vx + qw * tx + qy * tz - qz * ty;
    this.y = vy + qw * ty + qz * tx - qx * tz;
    this.z = vz + qw * tz + qx * ty - qy * tx;
    return this;
  }
  project(camera) {
    return this.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  }
  unproject(camera) {
    return this.applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld);
  }
  transformDirection(m) {
    const x = this.x, y = this.y, z2 = this.z;
    const e = m.elements;
    this.x = e[0] * x + e[4] * y + e[8] * z2;
    this.y = e[1] * x + e[5] * y + e[9] * z2;
    this.z = e[2] * x + e[6] * y + e[10] * z2;
    return this.normalize();
  }
  divide(v) {
    this.x /= v.x;
    this.y /= v.y;
    this.z /= v.z;
    return this;
  }
  divideScalar(scalar) {
    return this.multiplyScalar(1 / scalar);
  }
  min(v) {
    this.x = Math.min(this.x, v.x);
    this.y = Math.min(this.y, v.y);
    this.z = Math.min(this.z, v.z);
    return this;
  }
  max(v) {
    this.x = Math.max(this.x, v.x);
    this.y = Math.max(this.y, v.y);
    this.z = Math.max(this.z, v.z);
    return this;
  }
  clamp(min, max) {
    this.x = Math.max(min.x, Math.min(max.x, this.x));
    this.y = Math.max(min.y, Math.min(max.y, this.y));
    this.z = Math.max(min.z, Math.min(max.z, this.z));
    return this;
  }
  clampScalar(minVal, maxVal) {
    this.x = Math.max(minVal, Math.min(maxVal, this.x));
    this.y = Math.max(minVal, Math.min(maxVal, this.y));
    this.z = Math.max(minVal, Math.min(maxVal, this.z));
    return this;
  }
  clampLength(min, max) {
    const length = this.length();
    return this.divideScalar(length || 1).multiplyScalar(Math.max(min, Math.min(max, length)));
  }
  floor() {
    this.x = Math.floor(this.x);
    this.y = Math.floor(this.y);
    this.z = Math.floor(this.z);
    return this;
  }
  ceil() {
    this.x = Math.ceil(this.x);
    this.y = Math.ceil(this.y);
    this.z = Math.ceil(this.z);
    return this;
  }
  round() {
    this.x = Math.round(this.x);
    this.y = Math.round(this.y);
    this.z = Math.round(this.z);
    return this;
  }
  roundToZero() {
    this.x = Math.trunc(this.x);
    this.y = Math.trunc(this.y);
    this.z = Math.trunc(this.z);
    return this;
  }
  negate() {
    this.x = -this.x;
    this.y = -this.y;
    this.z = -this.z;
    return this;
  }
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  // TODO lengthSquared?
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
  }
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  setLength(length) {
    return this.normalize().multiplyScalar(length);
  }
  lerp(v, alpha) {
    this.x += (v.x - this.x) * alpha;
    this.y += (v.y - this.y) * alpha;
    this.z += (v.z - this.z) * alpha;
    return this;
  }
  lerpVectors(v1, v2, alpha) {
    this.x = v1.x + (v2.x - v1.x) * alpha;
    this.y = v1.y + (v2.y - v1.y) * alpha;
    this.z = v1.z + (v2.z - v1.z) * alpha;
    return this;
  }
  cross(v) {
    return this.crossVectors(this, v);
  }
  crossVectors(a, b) {
    const ax = a.x, ay = a.y, az = a.z;
    const bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by;
    this.y = az * bx - ax * bz;
    this.z = ax * by - ay * bx;
    return this;
  }
  projectOnVector(v) {
    const denominator = v.lengthSq();
    if (denominator === 0) return this.set(0, 0, 0);
    const scalar = v.dot(this) / denominator;
    return this.copy(v).multiplyScalar(scalar);
  }
  projectOnPlane(planeNormal) {
    _vector$c.copy(this).projectOnVector(planeNormal);
    return this.sub(_vector$c);
  }
  reflect(normal) {
    return this.sub(_vector$c.copy(normal).multiplyScalar(2 * this.dot(normal)));
  }
  angleTo(v) {
    const denominator = Math.sqrt(this.lengthSq() * v.lengthSq());
    if (denominator === 0) return Math.PI / 2;
    const theta = this.dot(v) / denominator;
    return Math.acos(clamp3(theta, -1, 1));
  }
  distanceTo(v) {
    return Math.sqrt(this.distanceToSquared(v));
  }
  distanceToSquared(v) {
    const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z;
    return dx * dx + dy * dy + dz * dz;
  }
  manhattanDistanceTo(v) {
    return Math.abs(this.x - v.x) + Math.abs(this.y - v.y) + Math.abs(this.z - v.z);
  }
  setFromSpherical(s) {
    return this.setFromSphericalCoords(s.radius, s.phi, s.theta);
  }
  setFromSphericalCoords(radius, phi, theta) {
    const sinPhiRadius = Math.sin(phi) * radius;
    this.x = sinPhiRadius * Math.sin(theta);
    this.y = Math.cos(phi) * radius;
    this.z = sinPhiRadius * Math.cos(theta);
    return this;
  }
  setFromCylindrical(c) {
    return this.setFromCylindricalCoords(c.radius, c.theta, c.y);
  }
  setFromCylindricalCoords(radius, theta, y) {
    this.x = radius * Math.sin(theta);
    this.y = y;
    this.z = radius * Math.cos(theta);
    return this;
  }
  setFromMatrixPosition(m) {
    const e = m.elements;
    this.x = e[12];
    this.y = e[13];
    this.z = e[14];
    return this;
  }
  setFromMatrixScale(m) {
    const sx = this.setFromMatrixColumn(m, 0).length();
    const sy = this.setFromMatrixColumn(m, 1).length();
    const sz = this.setFromMatrixColumn(m, 2).length();
    this.x = sx;
    this.y = sy;
    this.z = sz;
    return this;
  }
  setFromMatrixColumn(m, index) {
    return this.fromArray(m.elements, index * 4);
  }
  setFromMatrix3Column(m, index) {
    return this.fromArray(m.elements, index * 3);
  }
  setFromEuler(e) {
    this.x = e._x;
    this.y = e._y;
    this.z = e._z;
    return this;
  }
  setFromColor(c) {
    this.x = c.r;
    this.y = c.g;
    this.z = c.b;
    return this;
  }
  equals(v) {
    return v.x === this.x && v.y === this.y && v.z === this.z;
  }
  fromArray(array, offset = 0) {
    this.x = array[offset];
    this.y = array[offset + 1];
    this.z = array[offset + 2];
    return this;
  }
  toArray(array = [], offset = 0) {
    array[offset] = this.x;
    array[offset + 1] = this.y;
    array[offset + 2] = this.z;
    return array;
  }
  fromBufferAttribute(attribute, index) {
    this.x = attribute.getX(index);
    this.y = attribute.getY(index);
    this.z = attribute.getZ(index);
    return this;
  }
  random() {
    this.x = Math.random();
    this.y = Math.random();
    this.z = Math.random();
    return this;
  }
  randomDirection() {
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random() * 2 - 1;
    const c = Math.sqrt(1 - u * u);
    this.x = c * Math.cos(theta);
    this.y = u;
    this.z = c * Math.sin(theta);
    return this;
  }
  *[Symbol.iterator]() {
    yield this.x;
    yield this.y;
    yield this.z;
  }
};
var _vector$c = /* @__PURE__ */ new Vector3();
var _quaternion$4 = /* @__PURE__ */ new Quaternion();
var Matrix4 = class _Matrix4 {
  constructor(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
    _Matrix4.prototype.isMatrix4 = true;
    this.elements = [
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ];
    if (n11 !== void 0) {
      this.set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44);
    }
  }
  set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
    const te = this.elements;
    te[0] = n11;
    te[4] = n12;
    te[8] = n13;
    te[12] = n14;
    te[1] = n21;
    te[5] = n22;
    te[9] = n23;
    te[13] = n24;
    te[2] = n31;
    te[6] = n32;
    te[10] = n33;
    te[14] = n34;
    te[3] = n41;
    te[7] = n42;
    te[11] = n43;
    te[15] = n44;
    return this;
  }
  identity() {
    this.set(
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  clone() {
    return new _Matrix4().fromArray(this.elements);
  }
  copy(m) {
    const te = this.elements;
    const me = m.elements;
    te[0] = me[0];
    te[1] = me[1];
    te[2] = me[2];
    te[3] = me[3];
    te[4] = me[4];
    te[5] = me[5];
    te[6] = me[6];
    te[7] = me[7];
    te[8] = me[8];
    te[9] = me[9];
    te[10] = me[10];
    te[11] = me[11];
    te[12] = me[12];
    te[13] = me[13];
    te[14] = me[14];
    te[15] = me[15];
    return this;
  }
  copyPosition(m) {
    const te = this.elements, me = m.elements;
    te[12] = me[12];
    te[13] = me[13];
    te[14] = me[14];
    return this;
  }
  setFromMatrix3(m) {
    const me = m.elements;
    this.set(
      me[0],
      me[3],
      me[6],
      0,
      me[1],
      me[4],
      me[7],
      0,
      me[2],
      me[5],
      me[8],
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  extractBasis(xAxis, yAxis, zAxis) {
    xAxis.setFromMatrixColumn(this, 0);
    yAxis.setFromMatrixColumn(this, 1);
    zAxis.setFromMatrixColumn(this, 2);
    return this;
  }
  makeBasis(xAxis, yAxis, zAxis) {
    this.set(
      xAxis.x,
      yAxis.x,
      zAxis.x,
      0,
      xAxis.y,
      yAxis.y,
      zAxis.y,
      0,
      xAxis.z,
      yAxis.z,
      zAxis.z,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  extractRotation(m) {
    const te = this.elements;
    const me = m.elements;
    const scaleX = 1 / _v1$5.setFromMatrixColumn(m, 0).length();
    const scaleY = 1 / _v1$5.setFromMatrixColumn(m, 1).length();
    const scaleZ = 1 / _v1$5.setFromMatrixColumn(m, 2).length();
    te[0] = me[0] * scaleX;
    te[1] = me[1] * scaleX;
    te[2] = me[2] * scaleX;
    te[3] = 0;
    te[4] = me[4] * scaleY;
    te[5] = me[5] * scaleY;
    te[6] = me[6] * scaleY;
    te[7] = 0;
    te[8] = me[8] * scaleZ;
    te[9] = me[9] * scaleZ;
    te[10] = me[10] * scaleZ;
    te[11] = 0;
    te[12] = 0;
    te[13] = 0;
    te[14] = 0;
    te[15] = 1;
    return this;
  }
  makeRotationFromEuler(euler) {
    const te = this.elements;
    const x = euler.x, y = euler.y, z2 = euler.z;
    const a = Math.cos(x), b = Math.sin(x);
    const c = Math.cos(y), d = Math.sin(y);
    const e = Math.cos(z2), f = Math.sin(z2);
    if (euler.order === "XYZ") {
      const ae = a * e, af = a * f, be = b * e, bf = b * f;
      te[0] = c * e;
      te[4] = -c * f;
      te[8] = d;
      te[1] = af + be * d;
      te[5] = ae - bf * d;
      te[9] = -b * c;
      te[2] = bf - ae * d;
      te[6] = be + af * d;
      te[10] = a * c;
    } else if (euler.order === "YXZ") {
      const ce = c * e, cf = c * f, de = d * e, df = d * f;
      te[0] = ce + df * b;
      te[4] = de * b - cf;
      te[8] = a * d;
      te[1] = a * f;
      te[5] = a * e;
      te[9] = -b;
      te[2] = cf * b - de;
      te[6] = df + ce * b;
      te[10] = a * c;
    } else if (euler.order === "ZXY") {
      const ce = c * e, cf = c * f, de = d * e, df = d * f;
      te[0] = ce - df * b;
      te[4] = -a * f;
      te[8] = de + cf * b;
      te[1] = cf + de * b;
      te[5] = a * e;
      te[9] = df - ce * b;
      te[2] = -a * d;
      te[6] = b;
      te[10] = a * c;
    } else if (euler.order === "ZYX") {
      const ae = a * e, af = a * f, be = b * e, bf = b * f;
      te[0] = c * e;
      te[4] = be * d - af;
      te[8] = ae * d + bf;
      te[1] = c * f;
      te[5] = bf * d + ae;
      te[9] = af * d - be;
      te[2] = -d;
      te[6] = b * c;
      te[10] = a * c;
    } else if (euler.order === "YZX") {
      const ac = a * c, ad = a * d, bc = b * c, bd = b * d;
      te[0] = c * e;
      te[4] = bd - ac * f;
      te[8] = bc * f + ad;
      te[1] = f;
      te[5] = a * e;
      te[9] = -b * e;
      te[2] = -d * e;
      te[6] = ad * f + bc;
      te[10] = ac - bd * f;
    } else if (euler.order === "XZY") {
      const ac = a * c, ad = a * d, bc = b * c, bd = b * d;
      te[0] = c * e;
      te[4] = -f;
      te[8] = d * e;
      te[1] = ac * f + bd;
      te[5] = a * e;
      te[9] = ad * f - bc;
      te[2] = bc * f - ad;
      te[6] = b * e;
      te[10] = bd * f + ac;
    }
    te[3] = 0;
    te[7] = 0;
    te[11] = 0;
    te[12] = 0;
    te[13] = 0;
    te[14] = 0;
    te[15] = 1;
    return this;
  }
  makeRotationFromQuaternion(q) {
    return this.compose(_zero, q, _one);
  }
  lookAt(eye, target, up) {
    const te = this.elements;
    _z.subVectors(eye, target);
    if (_z.lengthSq() === 0) {
      _z.z = 1;
    }
    _z.normalize();
    _x.crossVectors(up, _z);
    if (_x.lengthSq() === 0) {
      if (Math.abs(up.z) === 1) {
        _z.x += 1e-4;
      } else {
        _z.z += 1e-4;
      }
      _z.normalize();
      _x.crossVectors(up, _z);
    }
    _x.normalize();
    _y.crossVectors(_z, _x);
    te[0] = _x.x;
    te[4] = _y.x;
    te[8] = _z.x;
    te[1] = _x.y;
    te[5] = _y.y;
    te[9] = _z.y;
    te[2] = _x.z;
    te[6] = _y.z;
    te[10] = _z.z;
    return this;
  }
  multiply(m) {
    return this.multiplyMatrices(this, m);
  }
  premultiply(m) {
    return this.multiplyMatrices(m, this);
  }
  multiplyMatrices(a, b) {
    const ae = a.elements;
    const be = b.elements;
    const te = this.elements;
    const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
    const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
    const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
    const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
    const b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
    const b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
    const b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
    const b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];
    te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
    te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
    te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
    te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;
    te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
    te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
    te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
    te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;
    te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
    te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
    te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
    te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;
    te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
    te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
    te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
    te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;
    return this;
  }
  multiplyScalar(s) {
    const te = this.elements;
    te[0] *= s;
    te[4] *= s;
    te[8] *= s;
    te[12] *= s;
    te[1] *= s;
    te[5] *= s;
    te[9] *= s;
    te[13] *= s;
    te[2] *= s;
    te[6] *= s;
    te[10] *= s;
    te[14] *= s;
    te[3] *= s;
    te[7] *= s;
    te[11] *= s;
    te[15] *= s;
    return this;
  }
  determinant() {
    const te = this.elements;
    const n11 = te[0], n12 = te[4], n13 = te[8], n14 = te[12];
    const n21 = te[1], n22 = te[5], n23 = te[9], n24 = te[13];
    const n31 = te[2], n32 = te[6], n33 = te[10], n34 = te[14];
    const n41 = te[3], n42 = te[7], n43 = te[11], n44 = te[15];
    return n41 * (+n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34) + n42 * (+n11 * n23 * n34 - n11 * n24 * n33 + n14 * n21 * n33 - n13 * n21 * n34 + n13 * n24 * n31 - n14 * n23 * n31) + n43 * (+n11 * n24 * n32 - n11 * n22 * n34 - n14 * n21 * n32 + n12 * n21 * n34 + n14 * n22 * n31 - n12 * n24 * n31) + n44 * (-n13 * n22 * n31 - n11 * n23 * n32 + n11 * n22 * n33 + n13 * n21 * n32 - n12 * n21 * n33 + n12 * n23 * n31);
  }
  transpose() {
    const te = this.elements;
    let tmp2;
    tmp2 = te[1];
    te[1] = te[4];
    te[4] = tmp2;
    tmp2 = te[2];
    te[2] = te[8];
    te[8] = tmp2;
    tmp2 = te[6];
    te[6] = te[9];
    te[9] = tmp2;
    tmp2 = te[3];
    te[3] = te[12];
    te[12] = tmp2;
    tmp2 = te[7];
    te[7] = te[13];
    te[13] = tmp2;
    tmp2 = te[11];
    te[11] = te[14];
    te[14] = tmp2;
    return this;
  }
  setPosition(x, y, z2) {
    const te = this.elements;
    if (x.isVector3) {
      te[12] = x.x;
      te[13] = x.y;
      te[14] = x.z;
    } else {
      te[12] = x;
      te[13] = y;
      te[14] = z2;
    }
    return this;
  }
  invert() {
    const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n41 = te[3], n12 = te[4], n22 = te[5], n32 = te[6], n42 = te[7], n13 = te[8], n23 = te[9], n33 = te[10], n43 = te[11], n14 = te[12], n24 = te[13], n34 = te[14], n44 = te[15], t11 = n23 * n34 * n42 - n24 * n33 * n42 + n24 * n32 * n43 - n22 * n34 * n43 - n23 * n32 * n44 + n22 * n33 * n44, t12 = n14 * n33 * n42 - n13 * n34 * n42 - n14 * n32 * n43 + n12 * n34 * n43 + n13 * n32 * n44 - n12 * n33 * n44, t13 = n13 * n24 * n42 - n14 * n23 * n42 + n14 * n22 * n43 - n12 * n24 * n43 - n13 * n22 * n44 + n12 * n23 * n44, t14 = n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34;
    const det = n11 * t11 + n21 * t12 + n31 * t13 + n41 * t14;
    if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    const detInv = 1 / det;
    te[0] = t11 * detInv;
    te[1] = (n24 * n33 * n41 - n23 * n34 * n41 - n24 * n31 * n43 + n21 * n34 * n43 + n23 * n31 * n44 - n21 * n33 * n44) * detInv;
    te[2] = (n22 * n34 * n41 - n24 * n32 * n41 + n24 * n31 * n42 - n21 * n34 * n42 - n22 * n31 * n44 + n21 * n32 * n44) * detInv;
    te[3] = (n23 * n32 * n41 - n22 * n33 * n41 - n23 * n31 * n42 + n21 * n33 * n42 + n22 * n31 * n43 - n21 * n32 * n43) * detInv;
    te[4] = t12 * detInv;
    te[5] = (n13 * n34 * n41 - n14 * n33 * n41 + n14 * n31 * n43 - n11 * n34 * n43 - n13 * n31 * n44 + n11 * n33 * n44) * detInv;
    te[6] = (n14 * n32 * n41 - n12 * n34 * n41 - n14 * n31 * n42 + n11 * n34 * n42 + n12 * n31 * n44 - n11 * n32 * n44) * detInv;
    te[7] = (n12 * n33 * n41 - n13 * n32 * n41 + n13 * n31 * n42 - n11 * n33 * n42 - n12 * n31 * n43 + n11 * n32 * n43) * detInv;
    te[8] = t13 * detInv;
    te[9] = (n14 * n23 * n41 - n13 * n24 * n41 - n14 * n21 * n43 + n11 * n24 * n43 + n13 * n21 * n44 - n11 * n23 * n44) * detInv;
    te[10] = (n12 * n24 * n41 - n14 * n22 * n41 + n14 * n21 * n42 - n11 * n24 * n42 - n12 * n21 * n44 + n11 * n22 * n44) * detInv;
    te[11] = (n13 * n22 * n41 - n12 * n23 * n41 - n13 * n21 * n42 + n11 * n23 * n42 + n12 * n21 * n43 - n11 * n22 * n43) * detInv;
    te[12] = t14 * detInv;
    te[13] = (n13 * n24 * n31 - n14 * n23 * n31 + n14 * n21 * n33 - n11 * n24 * n33 - n13 * n21 * n34 + n11 * n23 * n34) * detInv;
    te[14] = (n14 * n22 * n31 - n12 * n24 * n31 - n14 * n21 * n32 + n11 * n24 * n32 + n12 * n21 * n34 - n11 * n22 * n34) * detInv;
    te[15] = (n12 * n23 * n31 - n13 * n22 * n31 + n13 * n21 * n32 - n11 * n23 * n32 - n12 * n21 * n33 + n11 * n22 * n33) * detInv;
    return this;
  }
  scale(v) {
    const te = this.elements;
    const x = v.x, y = v.y, z2 = v.z;
    te[0] *= x;
    te[4] *= y;
    te[8] *= z2;
    te[1] *= x;
    te[5] *= y;
    te[9] *= z2;
    te[2] *= x;
    te[6] *= y;
    te[10] *= z2;
    te[3] *= x;
    te[7] *= y;
    te[11] *= z2;
    return this;
  }
  getMaxScaleOnAxis() {
    const te = this.elements;
    const scaleXSq = te[0] * te[0] + te[1] * te[1] + te[2] * te[2];
    const scaleYSq = te[4] * te[4] + te[5] * te[5] + te[6] * te[6];
    const scaleZSq = te[8] * te[8] + te[9] * te[9] + te[10] * te[10];
    return Math.sqrt(Math.max(scaleXSq, scaleYSq, scaleZSq));
  }
  makeTranslation(x, y, z2) {
    if (x.isVector3) {
      this.set(
        1,
        0,
        0,
        x.x,
        0,
        1,
        0,
        x.y,
        0,
        0,
        1,
        x.z,
        0,
        0,
        0,
        1
      );
    } else {
      this.set(
        1,
        0,
        0,
        x,
        0,
        1,
        0,
        y,
        0,
        0,
        1,
        z2,
        0,
        0,
        0,
        1
      );
    }
    return this;
  }
  makeRotationX(theta) {
    const c = Math.cos(theta), s = Math.sin(theta);
    this.set(
      1,
      0,
      0,
      0,
      0,
      c,
      -s,
      0,
      0,
      s,
      c,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  makeRotationY(theta) {
    const c = Math.cos(theta), s = Math.sin(theta);
    this.set(
      c,
      0,
      s,
      0,
      0,
      1,
      0,
      0,
      -s,
      0,
      c,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  makeRotationZ(theta) {
    const c = Math.cos(theta), s = Math.sin(theta);
    this.set(
      c,
      -s,
      0,
      0,
      s,
      c,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  makeRotationAxis(axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const t = 1 - c;
    const x = axis.x, y = axis.y, z2 = axis.z;
    const tx = t * x, ty = t * y;
    this.set(
      tx * x + c,
      tx * y - s * z2,
      tx * z2 + s * y,
      0,
      tx * y + s * z2,
      ty * y + c,
      ty * z2 - s * x,
      0,
      tx * z2 - s * y,
      ty * z2 + s * x,
      t * z2 * z2 + c,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  makeScale(x, y, z2) {
    this.set(
      x,
      0,
      0,
      0,
      0,
      y,
      0,
      0,
      0,
      0,
      z2,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  makeShear(xy, xz, yx, yz, zx, zy) {
    this.set(
      1,
      yx,
      zx,
      0,
      xy,
      1,
      zy,
      0,
      xz,
      yz,
      1,
      0,
      0,
      0,
      0,
      1
    );
    return this;
  }
  compose(position, quaternion, scale) {
    const te = this.elements;
    const x = quaternion._x, y = quaternion._y, z2 = quaternion._z, w = quaternion._w;
    const x2 = x + x, y2 = y + y, z22 = z2 + z2;
    const xx = x * x2, xy = x * y2, xz = x * z22;
    const yy = y * y2, yz = y * z22, zz = z2 * z22;
    const wx = w * x2, wy = w * y2, wz = w * z22;
    const sx = scale.x, sy = scale.y, sz = scale.z;
    te[0] = (1 - (yy + zz)) * sx;
    te[1] = (xy + wz) * sx;
    te[2] = (xz - wy) * sx;
    te[3] = 0;
    te[4] = (xy - wz) * sy;
    te[5] = (1 - (xx + zz)) * sy;
    te[6] = (yz + wx) * sy;
    te[7] = 0;
    te[8] = (xz + wy) * sz;
    te[9] = (yz - wx) * sz;
    te[10] = (1 - (xx + yy)) * sz;
    te[11] = 0;
    te[12] = position.x;
    te[13] = position.y;
    te[14] = position.z;
    te[15] = 1;
    return this;
  }
  decompose(position, quaternion, scale) {
    const te = this.elements;
    let sx = _v1$5.set(te[0], te[1], te[2]).length();
    const sy = _v1$5.set(te[4], te[5], te[6]).length();
    const sz = _v1$5.set(te[8], te[9], te[10]).length();
    const det = this.determinant();
    if (det < 0) sx = -sx;
    position.x = te[12];
    position.y = te[13];
    position.z = te[14];
    _m1$4.copy(this);
    const invSX = 1 / sx;
    const invSY = 1 / sy;
    const invSZ = 1 / sz;
    _m1$4.elements[0] *= invSX;
    _m1$4.elements[1] *= invSX;
    _m1$4.elements[2] *= invSX;
    _m1$4.elements[4] *= invSY;
    _m1$4.elements[5] *= invSY;
    _m1$4.elements[6] *= invSY;
    _m1$4.elements[8] *= invSZ;
    _m1$4.elements[9] *= invSZ;
    _m1$4.elements[10] *= invSZ;
    quaternion.setFromRotationMatrix(_m1$4);
    scale.x = sx;
    scale.y = sy;
    scale.z = sz;
    return this;
  }
  makePerspective(left, right, top, bottom, near2, far, coordinateSystem = WebGLCoordinateSystem) {
    const te = this.elements;
    const x = 2 * near2 / (right - left);
    const y = 2 * near2 / (top - bottom);
    const a = (right + left) / (right - left);
    const b = (top + bottom) / (top - bottom);
    let c, d;
    if (coordinateSystem === WebGLCoordinateSystem) {
      c = -(far + near2) / (far - near2);
      d = -2 * far * near2 / (far - near2);
    } else if (coordinateSystem === WebGPUCoordinateSystem) {
      c = -far / (far - near2);
      d = -far * near2 / (far - near2);
    } else {
      throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + coordinateSystem);
    }
    te[0] = x;
    te[4] = 0;
    te[8] = a;
    te[12] = 0;
    te[1] = 0;
    te[5] = y;
    te[9] = b;
    te[13] = 0;
    te[2] = 0;
    te[6] = 0;
    te[10] = c;
    te[14] = d;
    te[3] = 0;
    te[7] = 0;
    te[11] = -1;
    te[15] = 0;
    return this;
  }
  makeOrthographic(left, right, top, bottom, near2, far, coordinateSystem = WebGLCoordinateSystem) {
    const te = this.elements;
    const w = 1 / (right - left);
    const h = 1 / (top - bottom);
    const p = 1 / (far - near2);
    const x = (right + left) * w;
    const y = (top + bottom) * h;
    let z2, zInv;
    if (coordinateSystem === WebGLCoordinateSystem) {
      z2 = (far + near2) * p;
      zInv = -2 * p;
    } else if (coordinateSystem === WebGPUCoordinateSystem) {
      z2 = near2 * p;
      zInv = -1 * p;
    } else {
      throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + coordinateSystem);
    }
    te[0] = 2 * w;
    te[4] = 0;
    te[8] = 0;
    te[12] = -x;
    te[1] = 0;
    te[5] = 2 * h;
    te[9] = 0;
    te[13] = -y;
    te[2] = 0;
    te[6] = 0;
    te[10] = zInv;
    te[14] = -z2;
    te[3] = 0;
    te[7] = 0;
    te[11] = 0;
    te[15] = 1;
    return this;
  }
  equals(matrix) {
    const te = this.elements;
    const me = matrix.elements;
    for (let i = 0; i < 16; i++) {
      if (te[i] !== me[i]) return false;
    }
    return true;
  }
  fromArray(array, offset = 0) {
    for (let i = 0; i < 16; i++) {
      this.elements[i] = array[i + offset];
    }
    return this;
  }
  toArray(array = [], offset = 0) {
    const te = this.elements;
    array[offset] = te[0];
    array[offset + 1] = te[1];
    array[offset + 2] = te[2];
    array[offset + 3] = te[3];
    array[offset + 4] = te[4];
    array[offset + 5] = te[5];
    array[offset + 6] = te[6];
    array[offset + 7] = te[7];
    array[offset + 8] = te[8];
    array[offset + 9] = te[9];
    array[offset + 10] = te[10];
    array[offset + 11] = te[11];
    array[offset + 12] = te[12];
    array[offset + 13] = te[13];
    array[offset + 14] = te[14];
    array[offset + 15] = te[15];
    return array;
  }
};
var _v1$5 = /* @__PURE__ */ new Vector3();
var _m1$4 = /* @__PURE__ */ new Matrix4();
var _zero = /* @__PURE__ */ new Vector3(0, 0, 0);
var _one = /* @__PURE__ */ new Vector3(1, 1, 1);
var _x = /* @__PURE__ */ new Vector3();
var _y = /* @__PURE__ */ new Vector3();
var _z = /* @__PURE__ */ new Vector3();
var _matrix$2 = /* @__PURE__ */ new Matrix4();
var _quaternion$3 = /* @__PURE__ */ new Quaternion();
var Euler = class _Euler {
  constructor(x = 0, y = 0, z2 = 0, order = _Euler.DEFAULT_ORDER) {
    this.isEuler = true;
    this._x = x;
    this._y = y;
    this._z = z2;
    this._order = order;
  }
  get x() {
    return this._x;
  }
  set x(value) {
    this._x = value;
    this._onChangeCallback();
  }
  get y() {
    return this._y;
  }
  set y(value) {
    this._y = value;
    this._onChangeCallback();
  }
  get z() {
    return this._z;
  }
  set z(value) {
    this._z = value;
    this._onChangeCallback();
  }
  get order() {
    return this._order;
  }
  set order(value) {
    this._order = value;
    this._onChangeCallback();
  }
  set(x, y, z2, order = this._order) {
    this._x = x;
    this._y = y;
    this._z = z2;
    this._order = order;
    this._onChangeCallback();
    return this;
  }
  clone() {
    return new this.constructor(this._x, this._y, this._z, this._order);
  }
  copy(euler) {
    this._x = euler._x;
    this._y = euler._y;
    this._z = euler._z;
    this._order = euler._order;
    this._onChangeCallback();
    return this;
  }
  setFromRotationMatrix(m, order = this._order, update = true) {
    const te = m.elements;
    const m11 = te[0], m12 = te[4], m13 = te[8];
    const m21 = te[1], m22 = te[5], m23 = te[9];
    const m31 = te[2], m32 = te[6], m33 = te[10];
    switch (order) {
      case "XYZ":
        this._y = Math.asin(clamp3(m13, -1, 1));
        if (Math.abs(m13) < 0.9999999) {
          this._x = Math.atan2(-m23, m33);
          this._z = Math.atan2(-m12, m11);
        } else {
          this._x = Math.atan2(m32, m22);
          this._z = 0;
        }
        break;
      case "YXZ":
        this._x = Math.asin(-clamp3(m23, -1, 1));
        if (Math.abs(m23) < 0.9999999) {
          this._y = Math.atan2(m13, m33);
          this._z = Math.atan2(m21, m22);
        } else {
          this._y = Math.atan2(-m31, m11);
          this._z = 0;
        }
        break;
      case "ZXY":
        this._x = Math.asin(clamp3(m32, -1, 1));
        if (Math.abs(m32) < 0.9999999) {
          this._y = Math.atan2(-m31, m33);
          this._z = Math.atan2(-m12, m22);
        } else {
          this._y = 0;
          this._z = Math.atan2(m21, m11);
        }
        break;
      case "ZYX":
        this._y = Math.asin(-clamp3(m31, -1, 1));
        if (Math.abs(m31) < 0.9999999) {
          this._x = Math.atan2(m32, m33);
          this._z = Math.atan2(m21, m11);
        } else {
          this._x = 0;
          this._z = Math.atan2(-m12, m22);
        }
        break;
      case "YZX":
        this._z = Math.asin(clamp3(m21, -1, 1));
        if (Math.abs(m21) < 0.9999999) {
          this._x = Math.atan2(-m23, m22);
          this._y = Math.atan2(-m31, m11);
        } else {
          this._x = 0;
          this._y = Math.atan2(m13, m33);
        }
        break;
      case "XZY":
        this._z = Math.asin(-clamp3(m12, -1, 1));
        if (Math.abs(m12) < 0.9999999) {
          this._x = Math.atan2(m32, m22);
          this._y = Math.atan2(m13, m11);
        } else {
          this._x = Math.atan2(-m23, m33);
          this._y = 0;
        }
        break;
      default:
        console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: " + order);
    }
    this._order = order;
    if (update === true) this._onChangeCallback();
    return this;
  }
  setFromQuaternion(q, order, update) {
    _matrix$2.makeRotationFromQuaternion(q);
    return this.setFromRotationMatrix(_matrix$2, order, update);
  }
  setFromVector3(v, order = this._order) {
    return this.set(v.x, v.y, v.z, order);
  }
  reorder(newOrder) {
    _quaternion$3.setFromEuler(this);
    return this.setFromQuaternion(_quaternion$3, newOrder);
  }
  equals(euler) {
    return euler._x === this._x && euler._y === this._y && euler._z === this._z && euler._order === this._order;
  }
  fromArray(array) {
    this._x = array[0];
    this._y = array[1];
    this._z = array[2];
    if (array[3] !== void 0) this._order = array[3];
    this._onChangeCallback();
    return this;
  }
  toArray(array = [], offset = 0) {
    array[offset] = this._x;
    array[offset + 1] = this._y;
    array[offset + 2] = this._z;
    array[offset + 3] = this._order;
    return array;
  }
  _onChange(callback) {
    this._onChangeCallback = callback;
    return this;
  }
  _onChangeCallback() {
  }
  *[Symbol.iterator]() {
    yield this._x;
    yield this._y;
    yield this._z;
    yield this._order;
  }
};
Euler.DEFAULT_ORDER = "XYZ";
var Layers = class {
  constructor() {
    this.mask = 1 | 0;
  }
  set(channel) {
    this.mask = (1 << channel | 0) >>> 0;
  }
  enable(channel) {
    this.mask |= 1 << channel | 0;
  }
  enableAll() {
    this.mask = 4294967295 | 0;
  }
  toggle(channel) {
    this.mask ^= 1 << channel | 0;
  }
  disable(channel) {
    this.mask &= ~(1 << channel | 0);
  }
  disableAll() {
    this.mask = 0;
  }
  test(layers) {
    return (this.mask & layers.mask) !== 0;
  }
  isEnabled(channel) {
    return (this.mask & (1 << channel | 0)) !== 0;
  }
};
var _object3DId = 0;
var _v1$4 = /* @__PURE__ */ new Vector3();
var _q1 = /* @__PURE__ */ new Quaternion();
var _m1$3 = /* @__PURE__ */ new Matrix4();
var _target = /* @__PURE__ */ new Vector3();
var _position$3 = /* @__PURE__ */ new Vector3();
var _scale$2 = /* @__PURE__ */ new Vector3();
var _quaternion$2 = /* @__PURE__ */ new Quaternion();
var _xAxis = /* @__PURE__ */ new Vector3(1, 0, 0);
var _yAxis = /* @__PURE__ */ new Vector3(0, 1, 0);
var _zAxis = /* @__PURE__ */ new Vector3(0, 0, 1);
var _addedEvent = { type: "added" };
var _removedEvent = { type: "removed" };
var _childaddedEvent = { type: "childadded", child: null };
var _childremovedEvent = { type: "childremoved", child: null };
var Object3D = class _Object3D extends EventDispatcher {
  constructor() {
    super();
    this.isObject3D = true;
    Object.defineProperty(this, "id", { value: _object3DId++ });
    this.uuid = generateUUID();
    this.name = "";
    this.type = "Object3D";
    this.parent = null;
    this.children = [];
    this.up = _Object3D.DEFAULT_UP.clone();
    const position = new Vector3();
    const rotation = new Euler();
    const quaternion = new Quaternion();
    const scale = new Vector3(1, 1, 1);
    function onRotationChange() {
      quaternion.setFromEuler(rotation, false);
    }
    function onQuaternionChange() {
      rotation.setFromQuaternion(quaternion, void 0, false);
    }
    rotation._onChange(onRotationChange);
    quaternion._onChange(onQuaternionChange);
    Object.defineProperties(this, {
      position: {
        configurable: true,
        enumerable: true,
        value: position
      },
      rotation: {
        configurable: true,
        enumerable: true,
        value: rotation
      },
      quaternion: {
        configurable: true,
        enumerable: true,
        value: quaternion
      },
      scale: {
        configurable: true,
        enumerable: true,
        value: scale
      },
      modelViewMatrix: {
        value: new Matrix4()
      },
      normalMatrix: {
        value: new Matrix3()
      }
    });
    this.matrix = new Matrix4();
    this.matrixWorld = new Matrix4();
    this.matrixAutoUpdate = _Object3D.DEFAULT_MATRIX_AUTO_UPDATE;
    this.matrixWorldAutoUpdate = _Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE;
    this.matrixWorldNeedsUpdate = false;
    this.layers = new Layers();
    this.visible = true;
    this.castShadow = false;
    this.receiveShadow = false;
    this.frustumCulled = true;
    this.renderOrder = 0;
    this.animations = [];
    this.userData = {};
  }
  onBeforeShadow() {
  }
  onAfterShadow() {
  }
  onBeforeRender() {
  }
  onAfterRender() {
  }
  applyMatrix4(matrix) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    this.matrix.premultiply(matrix);
    this.matrix.decompose(this.position, this.quaternion, this.scale);
  }
  applyQuaternion(q) {
    this.quaternion.premultiply(q);
    return this;
  }
  setRotationFromAxisAngle(axis, angle) {
    this.quaternion.setFromAxisAngle(axis, angle);
  }
  setRotationFromEuler(euler) {
    this.quaternion.setFromEuler(euler, true);
  }
  setRotationFromMatrix(m) {
    this.quaternion.setFromRotationMatrix(m);
  }
  setRotationFromQuaternion(q) {
    this.quaternion.copy(q);
  }
  rotateOnAxis(axis, angle) {
    _q1.setFromAxisAngle(axis, angle);
    this.quaternion.multiply(_q1);
    return this;
  }
  rotateOnWorldAxis(axis, angle) {
    _q1.setFromAxisAngle(axis, angle);
    this.quaternion.premultiply(_q1);
    return this;
  }
  rotateX(angle) {
    return this.rotateOnAxis(_xAxis, angle);
  }
  rotateY(angle) {
    return this.rotateOnAxis(_yAxis, angle);
  }
  rotateZ(angle) {
    return this.rotateOnAxis(_zAxis, angle);
  }
  translateOnAxis(axis, distance) {
    _v1$4.copy(axis).applyQuaternion(this.quaternion);
    this.position.add(_v1$4.multiplyScalar(distance));
    return this;
  }
  translateX(distance) {
    return this.translateOnAxis(_xAxis, distance);
  }
  translateY(distance) {
    return this.translateOnAxis(_yAxis, distance);
  }
  translateZ(distance) {
    return this.translateOnAxis(_zAxis, distance);
  }
  localToWorld(vector) {
    this.updateWorldMatrix(true, false);
    return vector.applyMatrix4(this.matrixWorld);
  }
  worldToLocal(vector) {
    this.updateWorldMatrix(true, false);
    return vector.applyMatrix4(_m1$3.copy(this.matrixWorld).invert());
  }
  lookAt(x, y, z2) {
    if (x.isVector3) {
      _target.copy(x);
    } else {
      _target.set(x, y, z2);
    }
    const parent = this.parent;
    this.updateWorldMatrix(true, false);
    _position$3.setFromMatrixPosition(this.matrixWorld);
    if (this.isCamera || this.isLight) {
      _m1$3.lookAt(_position$3, _target, this.up);
    } else {
      _m1$3.lookAt(_target, _position$3, this.up);
    }
    this.quaternion.setFromRotationMatrix(_m1$3);
    if (parent) {
      _m1$3.extractRotation(parent.matrixWorld);
      _q1.setFromRotationMatrix(_m1$3);
      this.quaternion.premultiply(_q1.invert());
    }
  }
  add(object) {
    if (arguments.length > 1) {
      for (let i = 0; i < arguments.length; i++) {
        this.add(arguments[i]);
      }
      return this;
    }
    if (object === this) {
      console.error("THREE.Object3D.add: object can't be added as a child of itself.", object);
      return this;
    }
    if (object && object.isObject3D) {
      object.removeFromParent();
      object.parent = this;
      this.children.push(object);
      object.dispatchEvent(_addedEvent);
      _childaddedEvent.child = object;
      this.dispatchEvent(_childaddedEvent);
      _childaddedEvent.child = null;
    } else {
      console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.", object);
    }
    return this;
  }
  remove(object) {
    if (arguments.length > 1) {
      for (let i = 0; i < arguments.length; i++) {
        this.remove(arguments[i]);
      }
      return this;
    }
    const index = this.children.indexOf(object);
    if (index !== -1) {
      object.parent = null;
      this.children.splice(index, 1);
      object.dispatchEvent(_removedEvent);
      _childremovedEvent.child = object;
      this.dispatchEvent(_childremovedEvent);
      _childremovedEvent.child = null;
    }
    return this;
  }
  removeFromParent() {
    const parent = this.parent;
    if (parent !== null) {
      parent.remove(this);
    }
    return this;
  }
  clear() {
    return this.remove(...this.children);
  }
  attach(object) {
    this.updateWorldMatrix(true, false);
    _m1$3.copy(this.matrixWorld).invert();
    if (object.parent !== null) {
      object.parent.updateWorldMatrix(true, false);
      _m1$3.multiply(object.parent.matrixWorld);
    }
    object.applyMatrix4(_m1$3);
    object.removeFromParent();
    object.parent = this;
    this.children.push(object);
    object.updateWorldMatrix(false, true);
    object.dispatchEvent(_addedEvent);
    _childaddedEvent.child = object;
    this.dispatchEvent(_childaddedEvent);
    _childaddedEvent.child = null;
    return this;
  }
  getObjectById(id) {
    return this.getObjectByProperty("id", id);
  }
  getObjectByName(name) {
    return this.getObjectByProperty("name", name);
  }
  getObjectByProperty(name, value) {
    if (this[name] === value) return this;
    for (let i = 0, l = this.children.length; i < l; i++) {
      const child = this.children[i];
      const object = child.getObjectByProperty(name, value);
      if (object !== void 0) {
        return object;
      }
    }
    return void 0;
  }
  getObjectsByProperty(name, value, result = []) {
    if (this[name] === value) result.push(this);
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) {
      children[i].getObjectsByProperty(name, value, result);
    }
    return result;
  }
  getWorldPosition(target) {
    this.updateWorldMatrix(true, false);
    return target.setFromMatrixPosition(this.matrixWorld);
  }
  getWorldQuaternion(target) {
    this.updateWorldMatrix(true, false);
    this.matrixWorld.decompose(_position$3, target, _scale$2);
    return target;
  }
  getWorldScale(target) {
    this.updateWorldMatrix(true, false);
    this.matrixWorld.decompose(_position$3, _quaternion$2, target);
    return target;
  }
  getWorldDirection(target) {
    this.updateWorldMatrix(true, false);
    const e = this.matrixWorld.elements;
    return target.set(e[8], e[9], e[10]).normalize();
  }
  raycast() {
  }
  traverse(callback) {
    callback(this);
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) {
      children[i].traverse(callback);
    }
  }
  traverseVisible(callback) {
    if (this.visible === false) return;
    callback(this);
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) {
      children[i].traverseVisible(callback);
    }
  }
  traverseAncestors(callback) {
    const parent = this.parent;
    if (parent !== null) {
      callback(parent);
      parent.traverseAncestors(callback);
    }
  }
  updateMatrix() {
    this.matrix.compose(this.position, this.quaternion, this.scale);
    this.matrixWorldNeedsUpdate = true;
  }
  updateMatrixWorld(force) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) {
      if (this.matrixWorldAutoUpdate === true) {
        if (this.parent === null) {
          this.matrixWorld.copy(this.matrix);
        } else {
          this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
        }
      }
      this.matrixWorldNeedsUpdate = false;
      force = true;
    }
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) {
      const child = children[i];
      child.updateMatrixWorld(force);
    }
  }
  updateWorldMatrix(updateParents, updateChildren) {
    const parent = this.parent;
    if (updateParents === true && parent !== null) {
      parent.updateWorldMatrix(true, false);
    }
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldAutoUpdate === true) {
      if (this.parent === null) {
        this.matrixWorld.copy(this.matrix);
      } else {
        this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      }
    }
    if (updateChildren === true) {
      const children = this.children;
      for (let i = 0, l = children.length; i < l; i++) {
        const child = children[i];
        child.updateWorldMatrix(false, true);
      }
    }
  }
  toJSON(meta) {
    const isRootObject = meta === void 0 || typeof meta === "string";
    const output = {};
    if (isRootObject) {
      meta = {
        geometries: {},
        materials: {},
        textures: {},
        images: {},
        shapes: {},
        skeletons: {},
        animations: {},
        nodes: {}
      };
      output.metadata = {
        version: 4.6,
        type: "Object",
        generator: "Object3D.toJSON"
      };
    }
    const object = {};
    object.uuid = this.uuid;
    object.type = this.type;
    if (this.name !== "") object.name = this.name;
    if (this.castShadow === true) object.castShadow = true;
    if (this.receiveShadow === true) object.receiveShadow = true;
    if (this.visible === false) object.visible = false;
    if (this.frustumCulled === false) object.frustumCulled = false;
    if (this.renderOrder !== 0) object.renderOrder = this.renderOrder;
    if (Object.keys(this.userData).length > 0) object.userData = this.userData;
    object.layers = this.layers.mask;
    object.matrix = this.matrix.toArray();
    object.up = this.up.toArray();
    if (this.matrixAutoUpdate === false) object.matrixAutoUpdate = false;
    if (this.isInstancedMesh) {
      object.type = "InstancedMesh";
      object.count = this.count;
      object.instanceMatrix = this.instanceMatrix.toJSON();
      if (this.instanceColor !== null) object.instanceColor = this.instanceColor.toJSON();
    }
    if (this.isBatchedMesh) {
      object.type = "BatchedMesh";
      object.perObjectFrustumCulled = this.perObjectFrustumCulled;
      object.sortObjects = this.sortObjects;
      object.drawRanges = this._drawRanges;
      object.reservedRanges = this._reservedRanges;
      object.visibility = this._visibility;
      object.active = this._active;
      object.bounds = this._bounds.map((bound) => ({
        boxInitialized: bound.boxInitialized,
        boxMin: bound.box.min.toArray(),
        boxMax: bound.box.max.toArray(),
        sphereInitialized: bound.sphereInitialized,
        sphereRadius: bound.sphere.radius,
        sphereCenter: bound.sphere.center.toArray()
      }));
      object.maxInstanceCount = this._maxInstanceCount;
      object.maxVertexCount = this._maxVertexCount;
      object.maxIndexCount = this._maxIndexCount;
      object.geometryInitialized = this._geometryInitialized;
      object.geometryCount = this._geometryCount;
      object.matricesTexture = this._matricesTexture.toJSON(meta);
      if (this._colorsTexture !== null) object.colorsTexture = this._colorsTexture.toJSON(meta);
      if (this.boundingSphere !== null) {
        object.boundingSphere = {
          center: object.boundingSphere.center.toArray(),
          radius: object.boundingSphere.radius
        };
      }
      if (this.boundingBox !== null) {
        object.boundingBox = {
          min: object.boundingBox.min.toArray(),
          max: object.boundingBox.max.toArray()
        };
      }
    }
    function serialize(library, element) {
      if (library[element.uuid] === void 0) {
        library[element.uuid] = element.toJSON(meta);
      }
      return element.uuid;
    }
    if (this.isScene) {
      if (this.background) {
        if (this.background.isColor) {
          object.background = this.background.toJSON();
        } else if (this.background.isTexture) {
          object.background = this.background.toJSON(meta).uuid;
        }
      }
      if (this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== true) {
        object.environment = this.environment.toJSON(meta).uuid;
      }
    } else if (this.isMesh || this.isLine || this.isPoints) {
      object.geometry = serialize(meta.geometries, this.geometry);
      const parameters = this.geometry.parameters;
      if (parameters !== void 0 && parameters.shapes !== void 0) {
        const shapes = parameters.shapes;
        if (Array.isArray(shapes)) {
          for (let i = 0, l = shapes.length; i < l; i++) {
            const shape2 = shapes[i];
            serialize(meta.shapes, shape2);
          }
        } else {
          serialize(meta.shapes, shapes);
        }
      }
    }
    if (this.isSkinnedMesh) {
      object.bindMode = this.bindMode;
      object.bindMatrix = this.bindMatrix.toArray();
      if (this.skeleton !== void 0) {
        serialize(meta.skeletons, this.skeleton);
        object.skeleton = this.skeleton.uuid;
      }
    }
    if (this.material !== void 0) {
      if (Array.isArray(this.material)) {
        const uuids = [];
        for (let i = 0, l = this.material.length; i < l; i++) {
          uuids.push(serialize(meta.materials, this.material[i]));
        }
        object.material = uuids;
      } else {
        object.material = serialize(meta.materials, this.material);
      }
    }
    if (this.children.length > 0) {
      object.children = [];
      for (let i = 0; i < this.children.length; i++) {
        object.children.push(this.children[i].toJSON(meta).object);
      }
    }
    if (this.animations.length > 0) {
      object.animations = [];
      for (let i = 0; i < this.animations.length; i++) {
        const animation = this.animations[i];
        object.animations.push(serialize(meta.animations, animation));
      }
    }
    if (isRootObject) {
      const geometries = extractFromCache(meta.geometries);
      const materials = extractFromCache(meta.materials);
      const textures = extractFromCache(meta.textures);
      const images = extractFromCache(meta.images);
      const shapes = extractFromCache(meta.shapes);
      const skeletons = extractFromCache(meta.skeletons);
      const animations = extractFromCache(meta.animations);
      const nodes = extractFromCache(meta.nodes);
      if (geometries.length > 0) output.geometries = geometries;
      if (materials.length > 0) output.materials = materials;
      if (textures.length > 0) output.textures = textures;
      if (images.length > 0) output.images = images;
      if (shapes.length > 0) output.shapes = shapes;
      if (skeletons.length > 0) output.skeletons = skeletons;
      if (animations.length > 0) output.animations = animations;
      if (nodes.length > 0) output.nodes = nodes;
    }
    output.object = object;
    return output;
    function extractFromCache(cache) {
      const values = [];
      for (const key in cache) {
        const data = cache[key];
        delete data.metadata;
        values.push(data);
      }
      return values;
    }
  }
  clone(recursive) {
    return new this.constructor().copy(this, recursive);
  }
  copy(source, recursive = true) {
    this.name = source.name;
    this.up.copy(source.up);
    this.position.copy(source.position);
    this.rotation.order = source.rotation.order;
    this.quaternion.copy(source.quaternion);
    this.scale.copy(source.scale);
    this.matrix.copy(source.matrix);
    this.matrixWorld.copy(source.matrixWorld);
    this.matrixAutoUpdate = source.matrixAutoUpdate;
    this.matrixWorldAutoUpdate = source.matrixWorldAutoUpdate;
    this.matrixWorldNeedsUpdate = source.matrixWorldNeedsUpdate;
    this.layers.mask = source.layers.mask;
    this.visible = source.visible;
    this.castShadow = source.castShadow;
    this.receiveShadow = source.receiveShadow;
    this.frustumCulled = source.frustumCulled;
    this.renderOrder = source.renderOrder;
    this.animations = source.animations.slice();
    this.userData = JSON.parse(JSON.stringify(source.userData));
    if (recursive === true) {
      for (let i = 0; i < source.children.length; i++) {
        const child = source.children[i];
        this.add(child.clone());
      }
    }
    return this;
  }
};
Object3D.DEFAULT_UP = /* @__PURE__ */ new Vector3(0, 1, 0);
Object3D.DEFAULT_MATRIX_AUTO_UPDATE = true;
Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = true;
var _colorKeywords = {
  "aliceblue": 15792383,
  "antiquewhite": 16444375,
  "aqua": 65535,
  "aquamarine": 8388564,
  "azure": 15794175,
  "beige": 16119260,
  "bisque": 16770244,
  "black": 0,
  "blanchedalmond": 16772045,
  "blue": 255,
  "blueviolet": 9055202,
  "brown": 10824234,
  "burlywood": 14596231,
  "cadetblue": 6266528,
  "chartreuse": 8388352,
  "chocolate": 13789470,
  "coral": 16744272,
  "cornflowerblue": 6591981,
  "cornsilk": 16775388,
  "crimson": 14423100,
  "cyan": 65535,
  "darkblue": 139,
  "darkcyan": 35723,
  "darkgoldenrod": 12092939,
  "darkgray": 11119017,
  "darkgreen": 25600,
  "darkgrey": 11119017,
  "darkkhaki": 12433259,
  "darkmagenta": 9109643,
  "darkolivegreen": 5597999,
  "darkorange": 16747520,
  "darkorchid": 10040012,
  "darkred": 9109504,
  "darksalmon": 15308410,
  "darkseagreen": 9419919,
  "darkslateblue": 4734347,
  "darkslategray": 3100495,
  "darkslategrey": 3100495,
  "darkturquoise": 52945,
  "darkviolet": 9699539,
  "deeppink": 16716947,
  "deepskyblue": 49151,
  "dimgray": 6908265,
  "dimgrey": 6908265,
  "dodgerblue": 2003199,
  "firebrick": 11674146,
  "floralwhite": 16775920,
  "forestgreen": 2263842,
  "fuchsia": 16711935,
  "gainsboro": 14474460,
  "ghostwhite": 16316671,
  "gold": 16766720,
  "goldenrod": 14329120,
  "gray": 8421504,
  "green": 32768,
  "greenyellow": 11403055,
  "grey": 8421504,
  "honeydew": 15794160,
  "hotpink": 16738740,
  "indianred": 13458524,
  "indigo": 4915330,
  "ivory": 16777200,
  "khaki": 15787660,
  "lavender": 15132410,
  "lavenderblush": 16773365,
  "lawngreen": 8190976,
  "lemonchiffon": 16775885,
  "lightblue": 11393254,
  "lightcoral": 15761536,
  "lightcyan": 14745599,
  "lightgoldenrodyellow": 16448210,
  "lightgray": 13882323,
  "lightgreen": 9498256,
  "lightgrey": 13882323,
  "lightpink": 16758465,
  "lightsalmon": 16752762,
  "lightseagreen": 2142890,
  "lightskyblue": 8900346,
  "lightslategray": 7833753,
  "lightslategrey": 7833753,
  "lightsteelblue": 11584734,
  "lightyellow": 16777184,
  "lime": 65280,
  "limegreen": 3329330,
  "linen": 16445670,
  "magenta": 16711935,
  "maroon": 8388608,
  "mediumaquamarine": 6737322,
  "mediumblue": 205,
  "mediumorchid": 12211667,
  "mediumpurple": 9662683,
  "mediumseagreen": 3978097,
  "mediumslateblue": 8087790,
  "mediumspringgreen": 64154,
  "mediumturquoise": 4772300,
  "mediumvioletred": 13047173,
  "midnightblue": 1644912,
  "mintcream": 16121850,
  "mistyrose": 16770273,
  "moccasin": 16770229,
  "navajowhite": 16768685,
  "navy": 128,
  "oldlace": 16643558,
  "olive": 8421376,
  "olivedrab": 7048739,
  "orange": 16753920,
  "orangered": 16729344,
  "orchid": 14315734,
  "palegoldenrod": 15657130,
  "palegreen": 10025880,
  "paleturquoise": 11529966,
  "palevioletred": 14381203,
  "papayawhip": 16773077,
  "peachpuff": 16767673,
  "peru": 13468991,
  "pink": 16761035,
  "plum": 14524637,
  "powderblue": 11591910,
  "purple": 8388736,
  "rebeccapurple": 6697881,
  "red": 16711680,
  "rosybrown": 12357519,
  "royalblue": 4286945,
  "saddlebrown": 9127187,
  "salmon": 16416882,
  "sandybrown": 16032864,
  "seagreen": 3050327,
  "seashell": 16774638,
  "sienna": 10506797,
  "silver": 12632256,
  "skyblue": 8900331,
  "slateblue": 6970061,
  "slategray": 7372944,
  "slategrey": 7372944,
  "snow": 16775930,
  "springgreen": 65407,
  "steelblue": 4620980,
  "tan": 13808780,
  "teal": 32896,
  "thistle": 14204888,
  "tomato": 16737095,
  "turquoise": 4251856,
  "violet": 15631086,
  "wheat": 16113331,
  "white": 16777215,
  "whitesmoke": 16119285,
  "yellow": 16776960,
  "yellowgreen": 10145074
};
var _hslA = { h: 0, s: 0, l: 0 };
var _hslB = { h: 0, s: 0, l: 0 };
function hue2rgb(p, q, t) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t);
  return p;
}
var Color = class {
  constructor(r, g, b) {
    this.isColor = true;
    this.r = 1;
    this.g = 1;
    this.b = 1;
    return this.set(r, g, b);
  }
  set(r, g, b) {
    if (g === void 0 && b === void 0) {
      const value = r;
      if (value && value.isColor) {
        this.copy(value);
      } else if (typeof value === "number") {
        this.setHex(value);
      } else if (typeof value === "string") {
        this.setStyle(value);
      }
    } else {
      this.setRGB(r, g, b);
    }
    return this;
  }
  setScalar(scalar) {
    this.r = scalar;
    this.g = scalar;
    this.b = scalar;
    return this;
  }
  setHex(hex, colorSpace = SRGBColorSpace) {
    hex = Math.floor(hex);
    this.r = (hex >> 16 & 255) / 255;
    this.g = (hex >> 8 & 255) / 255;
    this.b = (hex & 255) / 255;
    ColorManagement.toWorkingColorSpace(this, colorSpace);
    return this;
  }
  setRGB(r, g, b, colorSpace = ColorManagement.workingColorSpace) {
    this.r = r;
    this.g = g;
    this.b = b;
    ColorManagement.toWorkingColorSpace(this, colorSpace);
    return this;
  }
  setHSL(h, s, l, colorSpace = ColorManagement.workingColorSpace) {
    h = euclideanModulo(h, 1);
    s = clamp3(s, 0, 1);
    l = clamp3(l, 0, 1);
    if (s === 0) {
      this.r = this.g = this.b = l;
    } else {
      const p = l <= 0.5 ? l * (1 + s) : l + s - l * s;
      const q = 2 * l - p;
      this.r = hue2rgb(q, p, h + 1 / 3);
      this.g = hue2rgb(q, p, h);
      this.b = hue2rgb(q, p, h - 1 / 3);
    }
    ColorManagement.toWorkingColorSpace(this, colorSpace);
    return this;
  }
  setStyle(style, colorSpace = SRGBColorSpace) {
    function handleAlpha(string) {
      if (string === void 0) return;
      if (parseFloat(string) < 1) {
        console.warn("THREE.Color: Alpha component of " + style + " will be ignored.");
      }
    }
    let m;
    if (m = /^(\w+)\(([^\)]*)\)/.exec(style)) {
      let color;
      const name = m[1];
      const components = m[2];
      switch (name) {
        case "rgb":
        case "rgba":
          if (color = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(components)) {
            handleAlpha(color[4]);
            return this.setRGB(
              Math.min(255, parseInt(color[1], 10)) / 255,
              Math.min(255, parseInt(color[2], 10)) / 255,
              Math.min(255, parseInt(color[3], 10)) / 255,
              colorSpace
            );
          }
          if (color = /^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(components)) {
            handleAlpha(color[4]);
            return this.setRGB(
              Math.min(100, parseInt(color[1], 10)) / 100,
              Math.min(100, parseInt(color[2], 10)) / 100,
              Math.min(100, parseInt(color[3], 10)) / 100,
              colorSpace
            );
          }
          break;
        case "hsl":
        case "hsla":
          if (color = /^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(components)) {
            handleAlpha(color[4]);
            return this.setHSL(
              parseFloat(color[1]) / 360,
              parseFloat(color[2]) / 100,
              parseFloat(color[3]) / 100,
              colorSpace
            );
          }
          break;
        default:
          console.warn("THREE.Color: Unknown color model " + style);
      }
    } else if (m = /^\#([A-Fa-f\d]+)$/.exec(style)) {
      const hex = m[1];
      const size = hex.length;
      if (size === 3) {
        return this.setRGB(
          parseInt(hex.charAt(0), 16) / 15,
          parseInt(hex.charAt(1), 16) / 15,
          parseInt(hex.charAt(2), 16) / 15,
          colorSpace
        );
      } else if (size === 6) {
        return this.setHex(parseInt(hex, 16), colorSpace);
      } else {
        console.warn("THREE.Color: Invalid hex color " + style);
      }
    } else if (style && style.length > 0) {
      return this.setColorName(style, colorSpace);
    }
    return this;
  }
  setColorName(style, colorSpace = SRGBColorSpace) {
    const hex = _colorKeywords[style.toLowerCase()];
    if (hex !== void 0) {
      this.setHex(hex, colorSpace);
    } else {
      console.warn("THREE.Color: Unknown color " + style);
    }
    return this;
  }
  clone() {
    return new this.constructor(this.r, this.g, this.b);
  }
  copy(color) {
    this.r = color.r;
    this.g = color.g;
    this.b = color.b;
    return this;
  }
  copySRGBToLinear(color) {
    this.r = SRGBToLinear(color.r);
    this.g = SRGBToLinear(color.g);
    this.b = SRGBToLinear(color.b);
    return this;
  }
  copyLinearToSRGB(color) {
    this.r = LinearToSRGB(color.r);
    this.g = LinearToSRGB(color.g);
    this.b = LinearToSRGB(color.b);
    return this;
  }
  convertSRGBToLinear() {
    this.copySRGBToLinear(this);
    return this;
  }
  convertLinearToSRGB() {
    this.copyLinearToSRGB(this);
    return this;
  }
  getHex(colorSpace = SRGBColorSpace) {
    ColorManagement.fromWorkingColorSpace(_color.copy(this), colorSpace);
    return Math.round(clamp3(_color.r * 255, 0, 255)) * 65536 + Math.round(clamp3(_color.g * 255, 0, 255)) * 256 + Math.round(clamp3(_color.b * 255, 0, 255));
  }
  getHexString(colorSpace = SRGBColorSpace) {
    return ("000000" + this.getHex(colorSpace).toString(16)).slice(-6);
  }
  getHSL(target, colorSpace = ColorManagement.workingColorSpace) {
    ColorManagement.fromWorkingColorSpace(_color.copy(this), colorSpace);
    const r = _color.r, g = _color.g, b = _color.b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let hue, saturation;
    const lightness = (min + max) / 2;
    if (min === max) {
      hue = 0;
      saturation = 0;
    } else {
      const delta = max - min;
      saturation = lightness <= 0.5 ? delta / (max + min) : delta / (2 - max - min);
      switch (max) {
        case r:
          hue = (g - b) / delta + (g < b ? 6 : 0);
          break;
        case g:
          hue = (b - r) / delta + 2;
          break;
        case b:
          hue = (r - g) / delta + 4;
          break;
      }
      hue /= 6;
    }
    target.h = hue;
    target.s = saturation;
    target.l = lightness;
    return target;
  }
  getRGB(target, colorSpace = ColorManagement.workingColorSpace) {
    ColorManagement.fromWorkingColorSpace(_color.copy(this), colorSpace);
    target.r = _color.r;
    target.g = _color.g;
    target.b = _color.b;
    return target;
  }
  getStyle(colorSpace = SRGBColorSpace) {
    ColorManagement.fromWorkingColorSpace(_color.copy(this), colorSpace);
    const r = _color.r, g = _color.g, b = _color.b;
    if (colorSpace !== SRGBColorSpace) {
      return `color(${colorSpace} ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)})`;
    }
    return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
  }
  offsetHSL(h, s, l) {
    this.getHSL(_hslA);
    return this.setHSL(_hslA.h + h, _hslA.s + s, _hslA.l + l);
  }
  add(color) {
    this.r += color.r;
    this.g += color.g;
    this.b += color.b;
    return this;
  }
  addColors(color1, color2) {
    this.r = color1.r + color2.r;
    this.g = color1.g + color2.g;
    this.b = color1.b + color2.b;
    return this;
  }
  addScalar(s) {
    this.r += s;
    this.g += s;
    this.b += s;
    return this;
  }
  sub(color) {
    this.r = Math.max(0, this.r - color.r);
    this.g = Math.max(0, this.g - color.g);
    this.b = Math.max(0, this.b - color.b);
    return this;
  }
  multiply(color) {
    this.r *= color.r;
    this.g *= color.g;
    this.b *= color.b;
    return this;
  }
  multiplyScalar(s) {
    this.r *= s;
    this.g *= s;
    this.b *= s;
    return this;
  }
  lerp(color, alpha) {
    this.r += (color.r - this.r) * alpha;
    this.g += (color.g - this.g) * alpha;
    this.b += (color.b - this.b) * alpha;
    return this;
  }
  lerpColors(color1, color2, alpha) {
    this.r = color1.r + (color2.r - color1.r) * alpha;
    this.g = color1.g + (color2.g - color1.g) * alpha;
    this.b = color1.b + (color2.b - color1.b) * alpha;
    return this;
  }
  lerpHSL(color, alpha) {
    this.getHSL(_hslA);
    color.getHSL(_hslB);
    const h = lerp3(_hslA.h, _hslB.h, alpha);
    const s = lerp3(_hslA.s, _hslB.s, alpha);
    const l = lerp3(_hslA.l, _hslB.l, alpha);
    this.setHSL(h, s, l);
    return this;
  }
  setFromVector3(v) {
    this.r = v.x;
    this.g = v.y;
    this.b = v.z;
    return this;
  }
  applyMatrix3(m) {
    const r = this.r, g = this.g, b = this.b;
    const e = m.elements;
    this.r = e[0] * r + e[3] * g + e[6] * b;
    this.g = e[1] * r + e[4] * g + e[7] * b;
    this.b = e[2] * r + e[5] * g + e[8] * b;
    return this;
  }
  equals(c) {
    return c.r === this.r && c.g === this.g && c.b === this.b;
  }
  fromArray(array, offset = 0) {
    this.r = array[offset];
    this.g = array[offset + 1];
    this.b = array[offset + 2];
    return this;
  }
  toArray(array = [], offset = 0) {
    array[offset] = this.r;
    array[offset + 1] = this.g;
    array[offset + 2] = this.b;
    return array;
  }
  fromBufferAttribute(attribute, index) {
    this.r = attribute.getX(index);
    this.g = attribute.getY(index);
    this.b = attribute.getZ(index);
    return this;
  }
  toJSON() {
    return this.getHex();
  }
  *[Symbol.iterator]() {
    yield this.r;
    yield this.g;
    yield this.b;
  }
};
var _color = /* @__PURE__ */ new Color();
Color.NAMES = _colorKeywords;
function cloneUniforms(src) {
  const dst = {};
  for (const u in src) {
    dst[u] = {};
    for (const p in src[u]) {
      const property = src[u][p];
      if (property && (property.isColor || property.isMatrix3 || property.isMatrix4 || property.isVector2 || property.isVector3 || property.isVector4 || property.isTexture || property.isQuaternion)) {
        if (property.isRenderTargetTexture) {
          console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().");
          dst[u][p] = null;
        } else {
          dst[u][p] = property.clone();
        }
      } else if (Array.isArray(property)) {
        dst[u][p] = property.slice();
      } else {
        dst[u][p] = property;
      }
    }
  }
  return dst;
}
function mergeUniforms(uniforms) {
  const merged = {};
  for (let u = 0; u < uniforms.length; u++) {
    const tmp2 = cloneUniforms(uniforms[u]);
    for (const p in tmp2) {
      merged[p] = tmp2[p];
    }
  }
  return merged;
}
var alphahash_fragment = "#ifdef USE_ALPHAHASH\n	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;\n#endif";
var alphahash_pars_fragment = "#ifdef USE_ALPHAHASH\n	const float ALPHA_HASH_SCALE = 0.05;\n	float hash2D( vec2 value ) {\n		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );\n	}\n	float hash3D( vec3 value ) {\n		return hash2D( vec2( hash2D( value.xy ), value.z ) );\n	}\n	float getAlphaHashThreshold( vec3 position ) {\n		float maxDeriv = max(\n			length( dFdx( position.xyz ) ),\n			length( dFdy( position.xyz ) )\n		);\n		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );\n		vec2 pixScales = vec2(\n			exp2( floor( log2( pixScale ) ) ),\n			exp2( ceil( log2( pixScale ) ) )\n		);\n		vec2 alpha = vec2(\n			hash3D( floor( pixScales.x * position.xyz ) ),\n			hash3D( floor( pixScales.y * position.xyz ) )\n		);\n		float lerpFactor = fract( log2( pixScale ) );\n		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;\n		float a = min( lerpFactor, 1.0 - lerpFactor );\n		vec3 cases = vec3(\n			x * x / ( 2.0 * a * ( 1.0 - a ) ),\n			( x - 0.5 * a ) / ( 1.0 - a ),\n			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )\n		);\n		float threshold = ( x < ( 1.0 - a ) )\n			? ( ( x < a ) ? cases.x : cases.y )\n			: cases.z;\n		return clamp( threshold , 1.0e-6, 1.0 );\n	}\n#endif";
var alphamap_fragment = "#ifdef USE_ALPHAMAP\n	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;\n#endif";
var alphamap_pars_fragment = "#ifdef USE_ALPHAMAP\n	uniform sampler2D alphaMap;\n#endif";
var alphatest_fragment = "#ifdef USE_ALPHATEST\n	#ifdef ALPHA_TO_COVERAGE\n	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );\n	if ( diffuseColor.a == 0.0 ) discard;\n	#else\n	if ( diffuseColor.a < alphaTest ) discard;\n	#endif\n#endif";
var alphatest_pars_fragment = "#ifdef USE_ALPHATEST\n	uniform float alphaTest;\n#endif";
var aomap_fragment = "#ifdef USE_AOMAP\n	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;\n	reflectedLight.indirectDiffuse *= ambientOcclusion;\n	#if defined( USE_CLEARCOAT ) \n		clearcoatSpecularIndirect *= ambientOcclusion;\n	#endif\n	#if defined( USE_SHEEN ) \n		sheenSpecularIndirect *= ambientOcclusion;\n	#endif\n	#if defined( USE_ENVMAP ) && defined( STANDARD )\n		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );\n		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );\n	#endif\n#endif";
var aomap_pars_fragment = "#ifdef USE_AOMAP\n	uniform sampler2D aoMap;\n	uniform float aoMapIntensity;\n#endif";
var batching_pars_vertex = "#ifdef USE_BATCHING\n	#if ! defined( GL_ANGLE_multi_draw )\n	#define gl_DrawID _gl_DrawID\n	uniform int _gl_DrawID;\n	#endif\n	uniform highp sampler2D batchingTexture;\n	uniform highp usampler2D batchingIdTexture;\n	mat4 getBatchingMatrix( const in float i ) {\n		int size = textureSize( batchingTexture, 0 ).x;\n		int j = int( i ) * 4;\n		int x = j % size;\n		int y = j / size;\n		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );\n		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );\n		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );\n		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );\n		return mat4( v1, v2, v3, v4 );\n	}\n	float getIndirectIndex( const in int i ) {\n		int size = textureSize( batchingIdTexture, 0 ).x;\n		int x = i % size;\n		int y = i / size;\n		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );\n	}\n#endif\n#ifdef USE_BATCHING_COLOR\n	uniform sampler2D batchingColorTexture;\n	vec3 getBatchingColor( const in float i ) {\n		int size = textureSize( batchingColorTexture, 0 ).x;\n		int j = int( i );\n		int x = j % size;\n		int y = j / size;\n		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;\n	}\n#endif";
var batching_vertex = "#ifdef USE_BATCHING\n	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );\n#endif";
var begin_vertex = "vec3 transformed = vec3( position );\n#ifdef USE_ALPHAHASH\n	vPosition = vec3( position );\n#endif";
var beginnormal_vertex = "vec3 objectNormal = vec3( normal );\n#ifdef USE_TANGENT\n	vec3 objectTangent = vec3( tangent.xyz );\n#endif";
var bsdfs = "float G_BlinnPhong_Implicit( ) {\n	return 0.25;\n}\nfloat D_BlinnPhong( const in float shininess, const in float dotNH ) {\n	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );\n}\nvec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {\n	vec3 halfDir = normalize( lightDir + viewDir );\n	float dotNH = saturate( dot( normal, halfDir ) );\n	float dotVH = saturate( dot( viewDir, halfDir ) );\n	vec3 F = F_Schlick( specularColor, 1.0, dotVH );\n	float G = G_BlinnPhong_Implicit( );\n	float D = D_BlinnPhong( shininess, dotNH );\n	return F * ( G * D );\n} // validated";
var iridescence_fragment = "#ifdef USE_IRIDESCENCE\n	const mat3 XYZ_TO_REC709 = mat3(\n		 3.2404542, -0.9692660,  0.0556434,\n		-1.5371385,  1.8760108, -0.2040259,\n		-0.4985314,  0.0415560,  1.0572252\n	);\n	vec3 Fresnel0ToIor( vec3 fresnel0 ) {\n		vec3 sqrtF0 = sqrt( fresnel0 );\n		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );\n	}\n	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {\n		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );\n	}\n	float IorToFresnel0( float transmittedIor, float incidentIor ) {\n		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));\n	}\n	vec3 evalSensitivity( float OPD, vec3 shift ) {\n		float phase = 2.0 * PI * OPD * 1.0e-9;\n		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );\n		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );\n		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );\n		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );\n		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );\n		xyz /= 1.0685e-7;\n		vec3 rgb = XYZ_TO_REC709 * xyz;\n		return rgb;\n	}\n	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {\n		vec3 I;\n		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );\n		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );\n		float cosTheta2Sq = 1.0 - sinTheta2Sq;\n		if ( cosTheta2Sq < 0.0 ) {\n			return vec3( 1.0 );\n		}\n		float cosTheta2 = sqrt( cosTheta2Sq );\n		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );\n		float R12 = F_Schlick( R0, 1.0, cosTheta1 );\n		float T121 = 1.0 - R12;\n		float phi12 = 0.0;\n		if ( iridescenceIOR < outsideIOR ) phi12 = PI;\n		float phi21 = PI - phi12;\n		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );\n		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );\n		vec3 phi23 = vec3( 0.0 );\n		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;\n		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;\n		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;\n		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;\n		vec3 phi = vec3( phi21 ) + phi23;\n		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );\n		vec3 r123 = sqrt( R123 );\n		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );\n		vec3 C0 = R12 + Rs;\n		I = C0;\n		vec3 Cm = Rs - T121;\n		for ( int m = 1; m <= 2; ++ m ) {\n			Cm *= r123;\n			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );\n			I += Cm * Sm;\n		}\n		return max( I, vec3( 0.0 ) );\n	}\n#endif";
var bumpmap_pars_fragment = "#ifdef USE_BUMPMAP\n	uniform sampler2D bumpMap;\n	uniform float bumpScale;\n	vec2 dHdxy_fwd() {\n		vec2 dSTdx = dFdx( vBumpMapUv );\n		vec2 dSTdy = dFdy( vBumpMapUv );\n		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;\n		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;\n		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;\n		return vec2( dBx, dBy );\n	}\n	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {\n		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );\n		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );\n		vec3 vN = surf_norm;\n		vec3 R1 = cross( vSigmaY, vN );\n		vec3 R2 = cross( vN, vSigmaX );\n		float fDet = dot( vSigmaX, R1 ) * faceDirection;\n		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );\n		return normalize( abs( fDet ) * surf_norm - vGrad );\n	}\n#endif";
var clipping_planes_fragment = "#if NUM_CLIPPING_PLANES > 0\n	vec4 plane;\n	#ifdef ALPHA_TO_COVERAGE\n		float distanceToPlane, distanceGradient;\n		float clipOpacity = 1.0;\n		#pragma unroll_loop_start\n		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {\n			plane = clippingPlanes[ i ];\n			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;\n			distanceGradient = fwidth( distanceToPlane ) / 2.0;\n			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );\n			if ( clipOpacity == 0.0 ) discard;\n		}\n		#pragma unroll_loop_end\n		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES\n			float unionClipOpacity = 1.0;\n			#pragma unroll_loop_start\n			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {\n				plane = clippingPlanes[ i ];\n				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;\n				distanceGradient = fwidth( distanceToPlane ) / 2.0;\n				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );\n			}\n			#pragma unroll_loop_end\n			clipOpacity *= 1.0 - unionClipOpacity;\n		#endif\n		diffuseColor.a *= clipOpacity;\n		if ( diffuseColor.a == 0.0 ) discard;\n	#else\n		#pragma unroll_loop_start\n		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {\n			plane = clippingPlanes[ i ];\n			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;\n		}\n		#pragma unroll_loop_end\n		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES\n			bool clipped = true;\n			#pragma unroll_loop_start\n			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {\n				plane = clippingPlanes[ i ];\n				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;\n			}\n			#pragma unroll_loop_end\n			if ( clipped ) discard;\n		#endif\n	#endif\n#endif";
var clipping_planes_pars_fragment = "#if NUM_CLIPPING_PLANES > 0\n	varying vec3 vClipPosition;\n	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];\n#endif";
var clipping_planes_pars_vertex = "#if NUM_CLIPPING_PLANES > 0\n	varying vec3 vClipPosition;\n#endif";
var clipping_planes_vertex = "#if NUM_CLIPPING_PLANES > 0\n	vClipPosition = - mvPosition.xyz;\n#endif";
var color_fragment = "#if defined( USE_COLOR_ALPHA )\n	diffuseColor *= vColor;\n#elif defined( USE_COLOR )\n	diffuseColor.rgb *= vColor;\n#endif";
var color_pars_fragment = "#if defined( USE_COLOR_ALPHA )\n	varying vec4 vColor;\n#elif defined( USE_COLOR )\n	varying vec3 vColor;\n#endif";
var color_pars_vertex = "#if defined( USE_COLOR_ALPHA )\n	varying vec4 vColor;\n#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )\n	varying vec3 vColor;\n#endif";
var color_vertex = "#if defined( USE_COLOR_ALPHA )\n	vColor = vec4( 1.0 );\n#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )\n	vColor = vec3( 1.0 );\n#endif\n#ifdef USE_COLOR\n	vColor *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n	vColor.xyz *= instanceColor.xyz;\n#endif\n#ifdef USE_BATCHING_COLOR\n	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );\n	vColor.xyz *= batchingColor.xyz;\n#endif";
var common = "#define PI 3.141592653589793\n#define PI2 6.283185307179586\n#define PI_HALF 1.5707963267948966\n#define RECIPROCAL_PI 0.3183098861837907\n#define RECIPROCAL_PI2 0.15915494309189535\n#define EPSILON 1e-6\n#ifndef saturate\n#define saturate( a ) clamp( a, 0.0, 1.0 )\n#endif\n#define whiteComplement( a ) ( 1.0 - saturate( a ) )\nfloat pow2( const in float x ) { return x*x; }\nvec3 pow2( const in vec3 x ) { return x*x; }\nfloat pow3( const in float x ) { return x*x*x; }\nfloat pow4( const in float x ) { float x2 = x*x; return x2*x2; }\nfloat max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }\nfloat average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }\nhighp float rand( const in vec2 uv ) {\n	const highp float a = 12.9898, b = 78.233, c = 43758.5453;\n	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );\n	return fract( sin( sn ) * c );\n}\n#ifdef HIGH_PRECISION\n	float precisionSafeLength( vec3 v ) { return length( v ); }\n#else\n	float precisionSafeLength( vec3 v ) {\n		float maxComponent = max3( abs( v ) );\n		return length( v / maxComponent ) * maxComponent;\n	}\n#endif\nstruct IncidentLight {\n	vec3 color;\n	vec3 direction;\n	bool visible;\n};\nstruct ReflectedLight {\n	vec3 directDiffuse;\n	vec3 directSpecular;\n	vec3 indirectDiffuse;\n	vec3 indirectSpecular;\n};\n#ifdef USE_ALPHAHASH\n	varying vec3 vPosition;\n#endif\nvec3 transformDirection( in vec3 dir, in mat4 matrix ) {\n	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );\n}\nvec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {\n	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );\n}\nmat3 transposeMat3( const in mat3 m ) {\n	mat3 tmp;\n	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );\n	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );\n	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );\n	return tmp;\n}\nbool isPerspectiveMatrix( mat4 m ) {\n	return m[ 2 ][ 3 ] == - 1.0;\n}\nvec2 equirectUv( in vec3 dir ) {\n	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;\n	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;\n	return vec2( u, v );\n}\nvec3 BRDF_Lambert( const in vec3 diffuseColor ) {\n	return RECIPROCAL_PI * diffuseColor;\n}\nvec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {\n	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );\n	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );\n}\nfloat F_Schlick( const in float f0, const in float f90, const in float dotVH ) {\n	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );\n	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );\n} // validated";
var cube_uv_reflection_fragment = "#ifdef ENVMAP_TYPE_CUBE_UV\n	#define cubeUV_minMipLevel 4.0\n	#define cubeUV_minTileSize 16.0\n	float getFace( vec3 direction ) {\n		vec3 absDirection = abs( direction );\n		float face = - 1.0;\n		if ( absDirection.x > absDirection.z ) {\n			if ( absDirection.x > absDirection.y )\n				face = direction.x > 0.0 ? 0.0 : 3.0;\n			else\n				face = direction.y > 0.0 ? 1.0 : 4.0;\n		} else {\n			if ( absDirection.z > absDirection.y )\n				face = direction.z > 0.0 ? 2.0 : 5.0;\n			else\n				face = direction.y > 0.0 ? 1.0 : 4.0;\n		}\n		return face;\n	}\n	vec2 getUV( vec3 direction, float face ) {\n		vec2 uv;\n		if ( face == 0.0 ) {\n			uv = vec2( direction.z, direction.y ) / abs( direction.x );\n		} else if ( face == 1.0 ) {\n			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );\n		} else if ( face == 2.0 ) {\n			uv = vec2( - direction.x, direction.y ) / abs( direction.z );\n		} else if ( face == 3.0 ) {\n			uv = vec2( - direction.z, direction.y ) / abs( direction.x );\n		} else if ( face == 4.0 ) {\n			uv = vec2( - direction.x, direction.z ) / abs( direction.y );\n		} else {\n			uv = vec2( direction.x, direction.y ) / abs( direction.z );\n		}\n		return 0.5 * ( uv + 1.0 );\n	}\n	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {\n		float face = getFace( direction );\n		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );\n		mipInt = max( mipInt, cubeUV_minMipLevel );\n		float faceSize = exp2( mipInt );\n		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;\n		if ( face > 2.0 ) {\n			uv.y += faceSize;\n			face -= 3.0;\n		}\n		uv.x += face * faceSize;\n		uv.x += filterInt * 3.0 * cubeUV_minTileSize;\n		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );\n		uv.x *= CUBEUV_TEXEL_WIDTH;\n		uv.y *= CUBEUV_TEXEL_HEIGHT;\n		#ifdef texture2DGradEXT\n			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;\n		#else\n			return texture2D( envMap, uv ).rgb;\n		#endif\n	}\n	#define cubeUV_r0 1.0\n	#define cubeUV_m0 - 2.0\n	#define cubeUV_r1 0.8\n	#define cubeUV_m1 - 1.0\n	#define cubeUV_r4 0.4\n	#define cubeUV_m4 2.0\n	#define cubeUV_r5 0.305\n	#define cubeUV_m5 3.0\n	#define cubeUV_r6 0.21\n	#define cubeUV_m6 4.0\n	float roughnessToMip( float roughness ) {\n		float mip = 0.0;\n		if ( roughness >= cubeUV_r1 ) {\n			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;\n		} else if ( roughness >= cubeUV_r4 ) {\n			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;\n		} else if ( roughness >= cubeUV_r5 ) {\n			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;\n		} else if ( roughness >= cubeUV_r6 ) {\n			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;\n		} else {\n			mip = - 2.0 * log2( 1.16 * roughness );		}\n		return mip;\n	}\n	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {\n		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );\n		float mipF = fract( mip );\n		float mipInt = floor( mip );\n		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );\n		if ( mipF == 0.0 ) {\n			return vec4( color0, 1.0 );\n		} else {\n			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );\n			return vec4( mix( color0, color1, mipF ), 1.0 );\n		}\n	}\n#endif";
var defaultnormal_vertex = "vec3 transformedNormal = objectNormal;\n#ifdef USE_TANGENT\n	vec3 transformedTangent = objectTangent;\n#endif\n#ifdef USE_BATCHING\n	mat3 bm = mat3( batchingMatrix );\n	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );\n	transformedNormal = bm * transformedNormal;\n	#ifdef USE_TANGENT\n		transformedTangent = bm * transformedTangent;\n	#endif\n#endif\n#ifdef USE_INSTANCING\n	mat3 im = mat3( instanceMatrix );\n	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );\n	transformedNormal = im * transformedNormal;\n	#ifdef USE_TANGENT\n		transformedTangent = im * transformedTangent;\n	#endif\n#endif\ntransformedNormal = normalMatrix * transformedNormal;\n#ifdef FLIP_SIDED\n	transformedNormal = - transformedNormal;\n#endif\n#ifdef USE_TANGENT\n	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;\n	#ifdef FLIP_SIDED\n		transformedTangent = - transformedTangent;\n	#endif\n#endif";
var displacementmap_pars_vertex = "#ifdef USE_DISPLACEMENTMAP\n	uniform sampler2D displacementMap;\n	uniform float displacementScale;\n	uniform float displacementBias;\n#endif";
var displacementmap_vertex = "#ifdef USE_DISPLACEMENTMAP\n	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );\n#endif";
var emissivemap_fragment = "#ifdef USE_EMISSIVEMAP\n	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );\n	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE\n		emissiveColor = sRGBTransferEOTF( emissiveColor );\n	#endif\n	totalEmissiveRadiance *= emissiveColor.rgb;\n#endif";
var emissivemap_pars_fragment = "#ifdef USE_EMISSIVEMAP\n	uniform sampler2D emissiveMap;\n#endif";
var colorspace_fragment = "gl_FragColor = linearToOutputTexel( gl_FragColor );";
var colorspace_pars_fragment = "vec4 LinearTransferOETF( in vec4 value ) {\n	return value;\n}\nvec4 sRGBTransferEOTF( in vec4 value ) {\n	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );\n}\nvec4 sRGBTransferOETF( in vec4 value ) {\n	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );\n}";
var envmap_fragment = "#ifdef USE_ENVMAP\n	#ifdef ENV_WORLDPOS\n		vec3 cameraToFrag;\n		if ( isOrthographic ) {\n			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );\n		} else {\n			cameraToFrag = normalize( vWorldPosition - cameraPosition );\n		}\n		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );\n		#ifdef ENVMAP_MODE_REFLECTION\n			vec3 reflectVec = reflect( cameraToFrag, worldNormal );\n		#else\n			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );\n		#endif\n	#else\n		vec3 reflectVec = vReflect;\n	#endif\n	#ifdef ENVMAP_TYPE_CUBE\n		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );\n	#else\n		vec4 envColor = vec4( 0.0 );\n	#endif\n	#ifdef ENVMAP_BLENDING_MULTIPLY\n		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );\n	#elif defined( ENVMAP_BLENDING_MIX )\n		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );\n	#elif defined( ENVMAP_BLENDING_ADD )\n		outgoingLight += envColor.xyz * specularStrength * reflectivity;\n	#endif\n#endif";
var envmap_common_pars_fragment = "#ifdef USE_ENVMAP\n	uniform float envMapIntensity;\n	uniform float flipEnvMap;\n	uniform mat3 envMapRotation;\n	#ifdef ENVMAP_TYPE_CUBE\n		uniform samplerCube envMap;\n	#else\n		uniform sampler2D envMap;\n	#endif\n	\n#endif";
var envmap_pars_fragment = "#ifdef USE_ENVMAP\n	uniform float reflectivity;\n	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )\n		#define ENV_WORLDPOS\n	#endif\n	#ifdef ENV_WORLDPOS\n		varying vec3 vWorldPosition;\n		uniform float refractionRatio;\n	#else\n		varying vec3 vReflect;\n	#endif\n#endif";
var envmap_pars_vertex = "#ifdef USE_ENVMAP\n	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )\n		#define ENV_WORLDPOS\n	#endif\n	#ifdef ENV_WORLDPOS\n		\n		varying vec3 vWorldPosition;\n	#else\n		varying vec3 vReflect;\n		uniform float refractionRatio;\n	#endif\n#endif";
var envmap_vertex = "#ifdef USE_ENVMAP\n	#ifdef ENV_WORLDPOS\n		vWorldPosition = worldPosition.xyz;\n	#else\n		vec3 cameraToVertex;\n		if ( isOrthographic ) {\n			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );\n		} else {\n			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );\n		}\n		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );\n		#ifdef ENVMAP_MODE_REFLECTION\n			vReflect = reflect( cameraToVertex, worldNormal );\n		#else\n			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );\n		#endif\n	#endif\n#endif";
var fog_vertex = "#ifdef USE_FOG\n	vFogDepth = - mvPosition.z;\n#endif";
var fog_pars_vertex = "#ifdef USE_FOG\n	varying float vFogDepth;\n#endif";
var fog_fragment = "#ifdef USE_FOG\n	#ifdef FOG_EXP2\n		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n	#else\n		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );\n	#endif\n	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n#endif";
var fog_pars_fragment = "#ifdef USE_FOG\n	uniform vec3 fogColor;\n	varying float vFogDepth;\n	#ifdef FOG_EXP2\n		uniform float fogDensity;\n	#else\n		uniform float fogNear;\n		uniform float fogFar;\n	#endif\n#endif";
var gradientmap_pars_fragment = "#ifdef USE_GRADIENTMAP\n	uniform sampler2D gradientMap;\n#endif\nvec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {\n	float dotNL = dot( normal, lightDirection );\n	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );\n	#ifdef USE_GRADIENTMAP\n		return vec3( texture2D( gradientMap, coord ).r );\n	#else\n		vec2 fw = fwidth( coord ) * 0.5;\n		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );\n	#endif\n}";
var lightmap_pars_fragment = "#ifdef USE_LIGHTMAP\n	uniform sampler2D lightMap;\n	uniform float lightMapIntensity;\n#endif";
var lights_lambert_fragment = "LambertMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;\nmaterial.specularStrength = specularStrength;";
var lights_lambert_pars_fragment = "varying vec3 vViewPosition;\nstruct LambertMaterial {\n	vec3 diffuseColor;\n	float specularStrength;\n};\nvoid RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {\n	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n	vec3 irradiance = dotNL * directLight.color;\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\nvoid RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\n#define RE_Direct				RE_Direct_Lambert\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert";
var lights_pars_begin = "uniform bool receiveShadow;\nuniform vec3 ambientLightColor;\n#if defined( USE_LIGHT_PROBES )\n	uniform vec3 lightProbe[ 9 ];\n#endif\nvec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {\n	float x = normal.x, y = normal.y, z = normal.z;\n	vec3 result = shCoefficients[ 0 ] * 0.886227;\n	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;\n	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;\n	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;\n	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;\n	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;\n	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );\n	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;\n	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );\n	return result;\n}\nvec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {\n	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );\n	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );\n	return irradiance;\n}\nvec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {\n	vec3 irradiance = ambientLightColor;\n	return irradiance;\n}\nfloat getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {\n	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );\n	if ( cutoffDistance > 0.0 ) {\n		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );\n	}\n	return distanceFalloff;\n}\nfloat getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {\n	return smoothstep( coneCosine, penumbraCosine, angleCosine );\n}\n#if NUM_DIR_LIGHTS > 0\n	struct DirectionalLight {\n		vec3 direction;\n		vec3 color;\n	};\n	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];\n	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {\n		light.color = directionalLight.color;\n		light.direction = directionalLight.direction;\n		light.visible = true;\n	}\n#endif\n#if NUM_POINT_LIGHTS > 0\n	struct PointLight {\n		vec3 position;\n		vec3 color;\n		float distance;\n		float decay;\n	};\n	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];\n	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {\n		vec3 lVector = pointLight.position - geometryPosition;\n		light.direction = normalize( lVector );\n		float lightDistance = length( lVector );\n		light.color = pointLight.color;\n		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );\n		light.visible = ( light.color != vec3( 0.0 ) );\n	}\n#endif\n#if NUM_SPOT_LIGHTS > 0\n	struct SpotLight {\n		vec3 position;\n		vec3 direction;\n		vec3 color;\n		float distance;\n		float decay;\n		float coneCos;\n		float penumbraCos;\n	};\n	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];\n	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {\n		vec3 lVector = spotLight.position - geometryPosition;\n		light.direction = normalize( lVector );\n		float angleCos = dot( light.direction, spotLight.direction );\n		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );\n		if ( spotAttenuation > 0.0 ) {\n			float lightDistance = length( lVector );\n			light.color = spotLight.color * spotAttenuation;\n			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );\n			light.visible = ( light.color != vec3( 0.0 ) );\n		} else {\n			light.color = vec3( 0.0 );\n			light.visible = false;\n		}\n	}\n#endif\n#if NUM_RECT_AREA_LIGHTS > 0\n	struct RectAreaLight {\n		vec3 color;\n		vec3 position;\n		vec3 halfWidth;\n		vec3 halfHeight;\n	};\n	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;\n	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];\n#endif\n#if NUM_HEMI_LIGHTS > 0\n	struct HemisphereLight {\n		vec3 direction;\n		vec3 skyColor;\n		vec3 groundColor;\n	};\n	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];\n	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {\n		float dotNL = dot( normal, hemiLight.direction );\n		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;\n		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );\n		return irradiance;\n	}\n#endif";
var envmap_physical_pars_fragment = "#ifdef USE_ENVMAP\n	vec3 getIBLIrradiance( const in vec3 normal ) {\n		#ifdef ENVMAP_TYPE_CUBE_UV\n			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );\n			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );\n			return PI * envMapColor.rgb * envMapIntensity;\n		#else\n			return vec3( 0.0 );\n		#endif\n	}\n	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {\n		#ifdef ENVMAP_TYPE_CUBE_UV\n			vec3 reflectVec = reflect( - viewDir, normal );\n			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );\n			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );\n			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );\n			return envMapColor.rgb * envMapIntensity;\n		#else\n			return vec3( 0.0 );\n		#endif\n	}\n	#ifdef USE_ANISOTROPY\n		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {\n			#ifdef ENVMAP_TYPE_CUBE_UV\n				vec3 bentNormal = cross( bitangent, viewDir );\n				bentNormal = normalize( cross( bentNormal, bitangent ) );\n				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );\n				return getIBLRadiance( viewDir, bentNormal, roughness );\n			#else\n				return vec3( 0.0 );\n			#endif\n		}\n	#endif\n#endif";
var lights_toon_fragment = "ToonMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;";
var lights_toon_pars_fragment = "varying vec3 vViewPosition;\nstruct ToonMaterial {\n	vec3 diffuseColor;\n};\nvoid RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {\n	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\nvoid RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\n#define RE_Direct				RE_Direct_Toon\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon";
var lights_phong_fragment = "BlinnPhongMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb;\nmaterial.specularColor = specular;\nmaterial.specularShininess = shininess;\nmaterial.specularStrength = specularStrength;";
var lights_phong_pars_fragment = "varying vec3 vViewPosition;\nstruct BlinnPhongMaterial {\n	vec3 diffuseColor;\n	vec3 specularColor;\n	float specularShininess;\n	float specularStrength;\n};\nvoid RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {\n	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n	vec3 irradiance = dotNL * directLight.color;\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;\n}\nvoid RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\n#define RE_Direct				RE_Direct_BlinnPhong\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong";
var lights_physical_fragment = "PhysicalMaterial material;\nmaterial.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );\nvec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );\nfloat geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );\nmaterial.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;\nmaterial.roughness = min( material.roughness, 1.0 );\n#ifdef IOR\n	material.ior = ior;\n	#ifdef USE_SPECULAR\n		float specularIntensityFactor = specularIntensity;\n		vec3 specularColorFactor = specularColor;\n		#ifdef USE_SPECULAR_COLORMAP\n			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;\n		#endif\n		#ifdef USE_SPECULAR_INTENSITYMAP\n			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;\n		#endif\n		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );\n	#else\n		float specularIntensityFactor = 1.0;\n		vec3 specularColorFactor = vec3( 1.0 );\n		material.specularF90 = 1.0;\n	#endif\n	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );\n#else\n	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );\n	material.specularF90 = 1.0;\n#endif\n#ifdef USE_CLEARCOAT\n	material.clearcoat = clearcoat;\n	material.clearcoatRoughness = clearcoatRoughness;\n	material.clearcoatF0 = vec3( 0.04 );\n	material.clearcoatF90 = 1.0;\n	#ifdef USE_CLEARCOATMAP\n		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;\n	#endif\n	#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;\n	#endif\n	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );\n	material.clearcoatRoughness += geometryRoughness;\n	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );\n#endif\n#ifdef USE_DISPERSION\n	material.dispersion = dispersion;\n#endif\n#ifdef USE_IRIDESCENCE\n	material.iridescence = iridescence;\n	material.iridescenceIOR = iridescenceIOR;\n	#ifdef USE_IRIDESCENCEMAP\n		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;\n	#endif\n	#ifdef USE_IRIDESCENCE_THICKNESSMAP\n		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;\n	#else\n		material.iridescenceThickness = iridescenceThicknessMaximum;\n	#endif\n#endif\n#ifdef USE_SHEEN\n	material.sheenColor = sheenColor;\n	#ifdef USE_SHEEN_COLORMAP\n		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;\n	#endif\n	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );\n	#ifdef USE_SHEEN_ROUGHNESSMAP\n		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;\n	#endif\n#endif\n#ifdef USE_ANISOTROPY\n	#ifdef USE_ANISOTROPYMAP\n		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );\n		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;\n		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;\n	#else\n		vec2 anisotropyV = anisotropyVector;\n	#endif\n	material.anisotropy = length( anisotropyV );\n	if( material.anisotropy == 0.0 ) {\n		anisotropyV = vec2( 1.0, 0.0 );\n	} else {\n		anisotropyV /= material.anisotropy;\n		material.anisotropy = saturate( material.anisotropy );\n	}\n	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );\n	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;\n	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;\n#endif";
var lights_physical_pars_fragment = "struct PhysicalMaterial {\n	vec3 diffuseColor;\n	float roughness;\n	vec3 specularColor;\n	float specularF90;\n	float dispersion;\n	#ifdef USE_CLEARCOAT\n		float clearcoat;\n		float clearcoatRoughness;\n		vec3 clearcoatF0;\n		float clearcoatF90;\n	#endif\n	#ifdef USE_IRIDESCENCE\n		float iridescence;\n		float iridescenceIOR;\n		float iridescenceThickness;\n		vec3 iridescenceFresnel;\n		vec3 iridescenceF0;\n	#endif\n	#ifdef USE_SHEEN\n		vec3 sheenColor;\n		float sheenRoughness;\n	#endif\n	#ifdef IOR\n		float ior;\n	#endif\n	#ifdef USE_TRANSMISSION\n		float transmission;\n		float transmissionAlpha;\n		float thickness;\n		float attenuationDistance;\n		vec3 attenuationColor;\n	#endif\n	#ifdef USE_ANISOTROPY\n		float anisotropy;\n		float alphaT;\n		vec3 anisotropyT;\n		vec3 anisotropyB;\n	#endif\n};\nvec3 clearcoatSpecularDirect = vec3( 0.0 );\nvec3 clearcoatSpecularIndirect = vec3( 0.0 );\nvec3 sheenSpecularDirect = vec3( 0.0 );\nvec3 sheenSpecularIndirect = vec3(0.0 );\nvec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {\n    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );\n    float x2 = x * x;\n    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );\n    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );\n}\nfloat V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {\n	float a2 = pow2( alpha );\n	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );\n	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );\n	return 0.5 / max( gv + gl, EPSILON );\n}\nfloat D_GGX( const in float alpha, const in float dotNH ) {\n	float a2 = pow2( alpha );\n	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;\n	return RECIPROCAL_PI * a2 / pow2( denom );\n}\n#ifdef USE_ANISOTROPY\n	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {\n		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );\n		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );\n		float v = 0.5 / ( gv + gl );\n		return saturate(v);\n	}\n	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {\n		float a2 = alphaT * alphaB;\n		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );\n		highp float v2 = dot( v, v );\n		float w2 = a2 / v2;\n		return RECIPROCAL_PI * a2 * pow2 ( w2 );\n	}\n#endif\n#ifdef USE_CLEARCOAT\n	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {\n		vec3 f0 = material.clearcoatF0;\n		float f90 = material.clearcoatF90;\n		float roughness = material.clearcoatRoughness;\n		float alpha = pow2( roughness );\n		vec3 halfDir = normalize( lightDir + viewDir );\n		float dotNL = saturate( dot( normal, lightDir ) );\n		float dotNV = saturate( dot( normal, viewDir ) );\n		float dotNH = saturate( dot( normal, halfDir ) );\n		float dotVH = saturate( dot( viewDir, halfDir ) );\n		vec3 F = F_Schlick( f0, f90, dotVH );\n		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );\n		float D = D_GGX( alpha, dotNH );\n		return F * ( V * D );\n	}\n#endif\nvec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {\n	vec3 f0 = material.specularColor;\n	float f90 = material.specularF90;\n	float roughness = material.roughness;\n	float alpha = pow2( roughness );\n	vec3 halfDir = normalize( lightDir + viewDir );\n	float dotNL = saturate( dot( normal, lightDir ) );\n	float dotNV = saturate( dot( normal, viewDir ) );\n	float dotNH = saturate( dot( normal, halfDir ) );\n	float dotVH = saturate( dot( viewDir, halfDir ) );\n	vec3 F = F_Schlick( f0, f90, dotVH );\n	#ifdef USE_IRIDESCENCE\n		F = mix( F, material.iridescenceFresnel, material.iridescence );\n	#endif\n	#ifdef USE_ANISOTROPY\n		float dotTL = dot( material.anisotropyT, lightDir );\n		float dotTV = dot( material.anisotropyT, viewDir );\n		float dotTH = dot( material.anisotropyT, halfDir );\n		float dotBL = dot( material.anisotropyB, lightDir );\n		float dotBV = dot( material.anisotropyB, viewDir );\n		float dotBH = dot( material.anisotropyB, halfDir );\n		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );\n		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );\n	#else\n		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );\n		float D = D_GGX( alpha, dotNH );\n	#endif\n	return F * ( V * D );\n}\nvec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {\n	const float LUT_SIZE = 64.0;\n	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;\n	const float LUT_BIAS = 0.5 / LUT_SIZE;\n	float dotNV = saturate( dot( N, V ) );\n	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );\n	uv = uv * LUT_SCALE + LUT_BIAS;\n	return uv;\n}\nfloat LTC_ClippedSphereFormFactor( const in vec3 f ) {\n	float l = length( f );\n	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );\n}\nvec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {\n	float x = dot( v1, v2 );\n	float y = abs( x );\n	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;\n	float b = 3.4175940 + ( 4.1616724 + y ) * y;\n	float v = a / b;\n	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;\n	return cross( v1, v2 ) * theta_sintheta;\n}\nvec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {\n	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];\n	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];\n	vec3 lightNormal = cross( v1, v2 );\n	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );\n	vec3 T1, T2;\n	T1 = normalize( V - N * dot( V, N ) );\n	T2 = - cross( N, T1 );\n	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );\n	vec3 coords[ 4 ];\n	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );\n	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );\n	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );\n	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );\n	coords[ 0 ] = normalize( coords[ 0 ] );\n	coords[ 1 ] = normalize( coords[ 1 ] );\n	coords[ 2 ] = normalize( coords[ 2 ] );\n	coords[ 3 ] = normalize( coords[ 3 ] );\n	vec3 vectorFormFactor = vec3( 0.0 );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );\n	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );\n	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );\n	return vec3( result );\n}\n#if defined( USE_SHEEN )\nfloat D_Charlie( float roughness, float dotNH ) {\n	float alpha = pow2( roughness );\n	float invAlpha = 1.0 / alpha;\n	float cos2h = dotNH * dotNH;\n	float sin2h = max( 1.0 - cos2h, 0.0078125 );\n	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );\n}\nfloat V_Neubelt( float dotNV, float dotNL ) {\n	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );\n}\nvec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {\n	vec3 halfDir = normalize( lightDir + viewDir );\n	float dotNL = saturate( dot( normal, lightDir ) );\n	float dotNV = saturate( dot( normal, viewDir ) );\n	float dotNH = saturate( dot( normal, halfDir ) );\n	float D = D_Charlie( sheenRoughness, dotNH );\n	float V = V_Neubelt( dotNV, dotNL );\n	return sheenColor * ( D * V );\n}\n#endif\nfloat IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {\n	float dotNV = saturate( dot( normal, viewDir ) );\n	float r2 = roughness * roughness;\n	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;\n	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;\n	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );\n	return saturate( DG * RECIPROCAL_PI );\n}\nvec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {\n	float dotNV = saturate( dot( normal, viewDir ) );\n	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );\n	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );\n	vec4 r = roughness * c0 + c1;\n	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;\n	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;\n	return fab;\n}\nvec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {\n	vec2 fab = DFGApprox( normal, viewDir, roughness );\n	return specularColor * fab.x + specularF90 * fab.y;\n}\n#ifdef USE_IRIDESCENCE\nvoid computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {\n#else\nvoid computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {\n#endif\n	vec2 fab = DFGApprox( normal, viewDir, roughness );\n	#ifdef USE_IRIDESCENCE\n		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );\n	#else\n		vec3 Fr = specularColor;\n	#endif\n	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;\n	float Ess = fab.x + fab.y;\n	float Ems = 1.0 - Ess;\n	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );\n	singleScatter += FssEss;\n	multiScatter += Fms * Ems;\n}\n#if NUM_RECT_AREA_LIGHTS > 0\n	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n		vec3 normal = geometryNormal;\n		vec3 viewDir = geometryViewDir;\n		vec3 position = geometryPosition;\n		vec3 lightPos = rectAreaLight.position;\n		vec3 halfWidth = rectAreaLight.halfWidth;\n		vec3 halfHeight = rectAreaLight.halfHeight;\n		vec3 lightColor = rectAreaLight.color;\n		float roughness = material.roughness;\n		vec3 rectCoords[ 4 ];\n		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;\n		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;\n		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;\n		vec2 uv = LTC_Uv( normal, viewDir, roughness );\n		vec4 t1 = texture2D( ltc_1, uv );\n		vec4 t2 = texture2D( ltc_2, uv );\n		mat3 mInv = mat3(\n			vec3( t1.x, 0, t1.y ),\n			vec3(    0, 1,    0 ),\n			vec3( t1.z, 0, t1.w )\n		);\n		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );\n		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );\n		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );\n	}\n#endif\nvoid RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n	vec3 irradiance = dotNL * directLight.color;\n	#ifdef USE_CLEARCOAT\n		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );\n		vec3 ccIrradiance = dotNLcc * directLight.color;\n		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );\n	#endif\n	#ifdef USE_SHEEN\n		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );\n	#endif\n	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );\n	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\nvoid RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}\nvoid RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {\n	#ifdef USE_CLEARCOAT\n		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );\n	#endif\n	#ifdef USE_SHEEN\n		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );\n	#endif\n	vec3 singleScattering = vec3( 0.0 );\n	vec3 multiScattering = vec3( 0.0 );\n	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;\n	#ifdef USE_IRIDESCENCE\n		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );\n	#else\n		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );\n	#endif\n	vec3 totalScattering = singleScattering + multiScattering;\n	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );\n	reflectedLight.indirectSpecular += radiance * singleScattering;\n	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;\n	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;\n}\n#define RE_Direct				RE_Direct_Physical\n#define RE_Direct_RectArea		RE_Direct_RectArea_Physical\n#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical\n#define RE_IndirectSpecular		RE_IndirectSpecular_Physical\nfloat computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {\n	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );\n}";
var lights_fragment_begin = "\nvec3 geometryPosition = - vViewPosition;\nvec3 geometryNormal = normal;\nvec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );\nvec3 geometryClearcoatNormal = vec3( 0.0 );\n#ifdef USE_CLEARCOAT\n	geometryClearcoatNormal = clearcoatNormal;\n#endif\n#ifdef USE_IRIDESCENCE\n	float dotNVi = saturate( dot( normal, geometryViewDir ) );\n	if ( material.iridescenceThickness == 0.0 ) {\n		material.iridescence = 0.0;\n	} else {\n		material.iridescence = saturate( material.iridescence );\n	}\n	if ( material.iridescence > 0.0 ) {\n		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );\n		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );\n	}\n#endif\nIncidentLight directLight;\n#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )\n	PointLight pointLight;\n	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0\n	PointLightShadow pointLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {\n		pointLight = pointLights[ i ];\n		getPointLightInfo( pointLight, geometryPosition, directLight );\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )\n		pointLightShadow = pointLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )\n	SpotLight spotLight;\n	vec4 spotColor;\n	vec3 spotLightCoord;\n	bool inSpotLightMap;\n	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0\n	SpotLightShadow spotLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {\n		spotLight = spotLights[ i ];\n		getSpotLightInfo( spotLight, geometryPosition, directLight );\n		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )\n		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX\n		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS\n		#else\n		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )\n		#endif\n		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )\n			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;\n			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );\n			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );\n			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;\n		#endif\n		#undef SPOT_LIGHT_MAP_INDEX\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n		spotLightShadow = spotLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )\n	DirectionalLight directionalLight;\n	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n	DirectionalLightShadow directionalLightShadow;\n	#endif\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {\n		directionalLight = directionalLights[ i ];\n		getDirectionalLightInfo( directionalLight, directLight );\n		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )\n		directionalLightShadow = directionalLightShadows[ i ];\n		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n		#endif\n		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )\n	RectAreaLight rectAreaLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {\n		rectAreaLight = rectAreaLights[ i ];\n		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n	}\n	#pragma unroll_loop_end\n#endif\n#if defined( RE_IndirectDiffuse )\n	vec3 iblIrradiance = vec3( 0.0 );\n	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );\n	#if defined( USE_LIGHT_PROBES )\n		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );\n	#endif\n	#if ( NUM_HEMI_LIGHTS > 0 )\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {\n			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );\n		}\n		#pragma unroll_loop_end\n	#endif\n#endif\n#if defined( RE_IndirectSpecular )\n	vec3 radiance = vec3( 0.0 );\n	vec3 clearcoatRadiance = vec3( 0.0 );\n#endif";
var lights_fragment_maps = "#if defined( RE_IndirectDiffuse )\n	#ifdef USE_LIGHTMAP\n		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );\n		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;\n		irradiance += lightMapIrradiance;\n	#endif\n	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )\n		iblIrradiance += getIBLIrradiance( geometryNormal );\n	#endif\n#endif\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n	#ifdef USE_ANISOTROPY\n		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );\n	#else\n		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n	#endif\n	#ifdef USE_CLEARCOAT\n		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );\n	#endif\n#endif";
var lights_fragment_end = "#if defined( RE_IndirectDiffuse )\n	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n#endif\n#if defined( RE_IndirectSpecular )\n	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n#endif";
var logdepthbuf_fragment = "#if defined( USE_LOGDEPTHBUF )\n	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;\n#endif";
var logdepthbuf_pars_fragment = "#if defined( USE_LOGDEPTHBUF )\n	uniform float logDepthBufFC;\n	varying float vFragDepth;\n	varying float vIsPerspective;\n#endif";
var logdepthbuf_pars_vertex = "#ifdef USE_LOGDEPTHBUF\n	varying float vFragDepth;\n	varying float vIsPerspective;\n#endif";
var logdepthbuf_vertex = "#ifdef USE_LOGDEPTHBUF\n	vFragDepth = 1.0 + gl_Position.w;\n	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );\n#endif";
var map_fragment = "#ifdef USE_MAP\n	vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n	#ifdef DECODE_VIDEO_TEXTURE\n		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );\n	#endif\n	diffuseColor *= sampledDiffuseColor;\n#endif";
var map_pars_fragment = "#ifdef USE_MAP\n	uniform sampler2D map;\n#endif";
var map_particle_fragment = "#if defined( USE_MAP ) || defined( USE_ALPHAMAP )\n	#if defined( USE_POINTS_UV )\n		vec2 uv = vUv;\n	#else\n		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;\n	#endif\n#endif\n#ifdef USE_MAP\n	diffuseColor *= texture2D( map, uv );\n#endif\n#ifdef USE_ALPHAMAP\n	diffuseColor.a *= texture2D( alphaMap, uv ).g;\n#endif";
var map_particle_pars_fragment = "#if defined( USE_POINTS_UV )\n	varying vec2 vUv;\n#else\n	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )\n		uniform mat3 uvTransform;\n	#endif\n#endif\n#ifdef USE_MAP\n	uniform sampler2D map;\n#endif\n#ifdef USE_ALPHAMAP\n	uniform sampler2D alphaMap;\n#endif";
var metalnessmap_fragment = "float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\n	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );\n	metalnessFactor *= texelMetalness.b;\n#endif";
var metalnessmap_pars_fragment = "#ifdef USE_METALNESSMAP\n	uniform sampler2D metalnessMap;\n#endif";
var morphinstance_vertex = "#ifdef USE_INSTANCING_MORPH\n	float morphTargetInfluences[ MORPHTARGETS_COUNT ];\n	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;\n	}\n#endif";
var morphcolor_vertex = "#if defined( USE_MORPHCOLORS )\n	vColor *= morphTargetBaseInfluence;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		#if defined( USE_COLOR_ALPHA )\n			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];\n		#elif defined( USE_COLOR )\n			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];\n		#endif\n	}\n#endif";
var morphnormal_vertex = "#ifdef USE_MORPHNORMALS\n	objectNormal *= morphTargetBaseInfluence;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];\n	}\n#endif";
var morphtarget_pars_vertex = "#ifdef USE_MORPHTARGETS\n	#ifndef USE_INSTANCING_MORPH\n		uniform float morphTargetBaseInfluence;\n		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];\n	#endif\n	uniform sampler2DArray morphTargetsTexture;\n	uniform ivec2 morphTargetsTextureSize;\n	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {\n		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;\n		int y = texelIndex / morphTargetsTextureSize.x;\n		int x = texelIndex - y * morphTargetsTextureSize.x;\n		ivec3 morphUV = ivec3( x, y, morphTargetIndex );\n		return texelFetch( morphTargetsTexture, morphUV, 0 );\n	}\n#endif";
var morphtarget_vertex = "#ifdef USE_MORPHTARGETS\n	transformed *= morphTargetBaseInfluence;\n	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {\n		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];\n	}\n#endif";
var normal_fragment_begin = "float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\n#ifdef FLAT_SHADED\n	vec3 fdx = dFdx( vViewPosition );\n	vec3 fdy = dFdy( vViewPosition );\n	vec3 normal = normalize( cross( fdx, fdy ) );\n#else\n	vec3 normal = normalize( vNormal );\n	#ifdef DOUBLE_SIDED\n		normal *= faceDirection;\n	#endif\n#endif\n#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )\n	#ifdef USE_TANGENT\n		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );\n	#else\n		mat3 tbn = getTangentFrame( - vViewPosition, normal,\n		#if defined( USE_NORMALMAP )\n			vNormalMapUv\n		#elif defined( USE_CLEARCOAT_NORMALMAP )\n			vClearcoatNormalMapUv\n		#else\n			vUv\n		#endif\n		);\n	#endif\n	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )\n		tbn[0] *= faceDirection;\n		tbn[1] *= faceDirection;\n	#endif\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	#ifdef USE_TANGENT\n		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );\n	#else\n		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );\n	#endif\n	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )\n		tbn2[0] *= faceDirection;\n		tbn2[1] *= faceDirection;\n	#endif\n#endif\nvec3 nonPerturbedNormal = normal;";
var normal_fragment_maps = "#ifdef USE_NORMALMAP_OBJECTSPACE\n	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\n	#ifdef FLIP_SIDED\n		normal = - normal;\n	#endif\n	#ifdef DOUBLE_SIDED\n		normal = normal * faceDirection;\n	#endif\n	normal = normalize( normalMatrix * normal );\n#elif defined( USE_NORMALMAP_TANGENTSPACE )\n	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\n	mapN.xy *= normalScale;\n	normal = normalize( tbn * mapN );\n#elif defined( USE_BUMPMAP )\n	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );\n#endif";
var normal_pars_fragment = "#ifndef FLAT_SHADED\n	varying vec3 vNormal;\n	#ifdef USE_TANGENT\n		varying vec3 vTangent;\n		varying vec3 vBitangent;\n	#endif\n#endif";
var normal_pars_vertex = "#ifndef FLAT_SHADED\n	varying vec3 vNormal;\n	#ifdef USE_TANGENT\n		varying vec3 vTangent;\n		varying vec3 vBitangent;\n	#endif\n#endif";
var normal_vertex = "#ifndef FLAT_SHADED\n	vNormal = normalize( transformedNormal );\n	#ifdef USE_TANGENT\n		vTangent = normalize( transformedTangent );\n		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );\n	#endif\n#endif";
var normalmap_pars_fragment = "#ifdef USE_NORMALMAP\n	uniform sampler2D normalMap;\n	uniform vec2 normalScale;\n#endif\n#ifdef USE_NORMALMAP_OBJECTSPACE\n	uniform mat3 normalMatrix;\n#endif\n#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )\n	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {\n		vec3 q0 = dFdx( eye_pos.xyz );\n		vec3 q1 = dFdy( eye_pos.xyz );\n		vec2 st0 = dFdx( uv.st );\n		vec2 st1 = dFdy( uv.st );\n		vec3 N = surf_norm;\n		vec3 q1perp = cross( q1, N );\n		vec3 q0perp = cross( N, q0 );\n		vec3 T = q1perp * st0.x + q0perp * st1.x;\n		vec3 B = q1perp * st0.y + q0perp * st1.y;\n		float det = max( dot( T, T ), dot( B, B ) );\n		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );\n		return mat3( T * scale, B * scale, N );\n	}\n#endif";
var clearcoat_normal_fragment_begin = "#ifdef USE_CLEARCOAT\n	vec3 clearcoatNormal = nonPerturbedNormal;\n#endif";
var clearcoat_normal_fragment_maps = "#ifdef USE_CLEARCOAT_NORMALMAP\n	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;\n	clearcoatMapN.xy *= clearcoatNormalScale;\n	clearcoatNormal = normalize( tbn2 * clearcoatMapN );\n#endif";
var clearcoat_pars_fragment = "#ifdef USE_CLEARCOATMAP\n	uniform sampler2D clearcoatMap;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	uniform sampler2D clearcoatNormalMap;\n	uniform vec2 clearcoatNormalScale;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	uniform sampler2D clearcoatRoughnessMap;\n#endif";
var iridescence_pars_fragment = "#ifdef USE_IRIDESCENCEMAP\n	uniform sampler2D iridescenceMap;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	uniform sampler2D iridescenceThicknessMap;\n#endif";
var opaque_fragment = "#ifdef OPAQUE\ndiffuseColor.a = 1.0;\n#endif\n#ifdef USE_TRANSMISSION\ndiffuseColor.a *= material.transmissionAlpha;\n#endif\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );";
var packing = "vec3 packNormalToRGB( const in vec3 normal ) {\n	return normalize( normal ) * 0.5 + 0.5;\n}\nvec3 unpackRGBToNormal( const in vec3 rgb ) {\n	return 2.0 * rgb.xyz - 1.0;\n}\nconst float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;\nconst float Inv255 = 1. / 255.;\nconst vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );\nconst vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );\nconst vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );\nconst vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );\nvec4 packDepthToRGBA( const in float v ) {\n	if( v <= 0.0 )\n		return vec4( 0., 0., 0., 0. );\n	if( v >= 1.0 )\n		return vec4( 1., 1., 1., 1. );\n	float vuf;\n	float af = modf( v * PackFactors.a, vuf );\n	float bf = modf( vuf * ShiftRight8, vuf );\n	float gf = modf( vuf * ShiftRight8, vuf );\n	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );\n}\nvec3 packDepthToRGB( const in float v ) {\n	if( v <= 0.0 )\n		return vec3( 0., 0., 0. );\n	if( v >= 1.0 )\n		return vec3( 1., 1., 1. );\n	float vuf;\n	float bf = modf( v * PackFactors.b, vuf );\n	float gf = modf( vuf * ShiftRight8, vuf );\n	return vec3( vuf * Inv255, gf * PackUpscale, bf );\n}\nvec2 packDepthToRG( const in float v ) {\n	if( v <= 0.0 )\n		return vec2( 0., 0. );\n	if( v >= 1.0 )\n		return vec2( 1., 1. );\n	float vuf;\n	float gf = modf( v * 256., vuf );\n	return vec2( vuf * Inv255, gf );\n}\nfloat unpackRGBAToDepth( const in vec4 v ) {\n	return dot( v, UnpackFactors4 );\n}\nfloat unpackRGBToDepth( const in vec3 v ) {\n	return dot( v, UnpackFactors3 );\n}\nfloat unpackRGToDepth( const in vec2 v ) {\n	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;\n}\nvec4 pack2HalfToRGBA( const in vec2 v ) {\n	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );\n	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );\n}\nvec2 unpackRGBATo2Half( const in vec4 v ) {\n	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );\n}\nfloat viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {\n	return ( viewZ + near ) / ( near - far );\n}\nfloat orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {\n	return depth * ( near - far ) - near;\n}\nfloat viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {\n	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );\n}\nfloat perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {\n	return ( near * far ) / ( ( far - near ) * depth - far );\n}";
var premultiplied_alpha_fragment = "#ifdef PREMULTIPLIED_ALPHA\n	gl_FragColor.rgb *= gl_FragColor.a;\n#endif";
var project_vertex = "vec4 mvPosition = vec4( transformed, 1.0 );\n#ifdef USE_BATCHING\n	mvPosition = batchingMatrix * mvPosition;\n#endif\n#ifdef USE_INSTANCING\n	mvPosition = instanceMatrix * mvPosition;\n#endif\nmvPosition = modelViewMatrix * mvPosition;\ngl_Position = projectionMatrix * mvPosition;";
var dithering_fragment = "#ifdef DITHERING\n	gl_FragColor.rgb = dithering( gl_FragColor.rgb );\n#endif";
var dithering_pars_fragment = "#ifdef DITHERING\n	vec3 dithering( vec3 color ) {\n		float grid_position = rand( gl_FragCoord.xy );\n		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );\n		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );\n		return color + dither_shift_RGB;\n	}\n#endif";
var roughnessmap_fragment = "float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\n	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );\n	roughnessFactor *= texelRoughness.g;\n#endif";
var roughnessmap_pars_fragment = "#ifdef USE_ROUGHNESSMAP\n	uniform sampler2D roughnessMap;\n#endif";
var shadowmap_pars_fragment = "#if NUM_SPOT_LIGHT_COORDS > 0\n	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];\n#endif\n#if NUM_SPOT_LIGHT_MAPS > 0\n	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];\n#endif\n#ifdef USE_SHADOWMAP\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];\n		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n		struct DirectionalLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_SPOT_LIGHT_SHADOWS > 0\n		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];\n		struct SpotLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];\n		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];\n		struct PointLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n			float shadowCameraNear;\n			float shadowCameraFar;\n		};\n		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];\n	#endif\n	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {\n		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );\n	}\n	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {\n		return unpackRGBATo2Half( texture2D( shadow, uv ) );\n	}\n	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){\n		float occlusion = 1.0;\n		vec2 distribution = texture2DDistribution( shadow, uv );\n		float hard_shadow = step( compare , distribution.x );\n		if (hard_shadow != 1.0 ) {\n			float distance = compare - distribution.x ;\n			float variance = max( 0.00000, distribution.y * distribution.y );\n			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );\n		}\n		return occlusion;\n	}\n	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\n		float shadow = 1.0;\n		shadowCoord.xyz /= shadowCoord.w;\n		shadowCoord.z += shadowBias;\n		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;\n		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;\n		if ( frustumTest ) {\n		#if defined( SHADOWMAP_TYPE_PCF )\n			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;\n			float dx0 = - texelSize.x * shadowRadius;\n			float dy0 = - texelSize.y * shadowRadius;\n			float dx1 = + texelSize.x * shadowRadius;\n			float dy1 = + texelSize.y * shadowRadius;\n			float dx2 = dx0 / 2.0;\n			float dy2 = dy0 / 2.0;\n			float dx3 = dx1 / 2.0;\n			float dy3 = dy1 / 2.0;\n			shadow = (\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )\n			) * ( 1.0 / 17.0 );\n		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;\n			float dx = texelSize.x;\n			float dy = texelSize.y;\n			vec2 uv = shadowCoord.xy;\n			vec2 f = fract( uv * shadowMapSize + 0.5 );\n			uv -= f * texelSize;\n			shadow = (\n				texture2DCompare( shadowMap, uv, shadowCoord.z ) +\n				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +\n				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +\n				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),\n					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),\n					 f.x ) +\n				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),\n					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),\n					 f.x ) +\n				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),\n					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),\n					 f.y ) +\n				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),\n					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),\n					 f.y ) +\n				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),\n						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),\n						  f.x ),\n					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),\n						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),\n						  f.x ),\n					 f.y )\n			) * ( 1.0 / 9.0 );\n		#elif defined( SHADOWMAP_TYPE_VSM )\n			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );\n		#else\n			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );\n		#endif\n		}\n		return mix( 1.0, shadow, shadowIntensity );\n	}\n	vec2 cubeToUV( vec3 v, float texelSizeY ) {\n		vec3 absV = abs( v );\n		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );\n		absV *= scaleToCube;\n		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );\n		vec2 planar = v.xy;\n		float almostATexel = 1.5 * texelSizeY;\n		float almostOne = 1.0 - almostATexel;\n		if ( absV.z >= almostOne ) {\n			if ( v.z > 0.0 )\n				planar.x = 4.0 - v.x;\n		} else if ( absV.x >= almostOne ) {\n			float signX = sign( v.x );\n			planar.x = v.z * signX + 2.0 * signX;\n		} else if ( absV.y >= almostOne ) {\n			float signY = sign( v.y );\n			planar.x = v.x + 2.0 * signY + 2.0;\n			planar.y = v.z * signY - 2.0;\n		}\n		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );\n	}\n	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {\n		float shadow = 1.0;\n		vec3 lightToPosition = shadowCoord.xyz;\n		\n		float lightToPositionLength = length( lightToPosition );\n		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {\n			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;\n			vec3 bd3D = normalize( lightToPosition );\n			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );\n			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )\n				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;\n				shadow = (\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +\n					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )\n				) * ( 1.0 / 9.0 );\n			#else\n				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );\n			#endif\n		}\n		return mix( 1.0, shadow, shadowIntensity );\n	}\n#endif";
var shadowmap_pars_vertex = "#if NUM_SPOT_LIGHT_COORDS > 0\n	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];\n	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];\n#endif\n#ifdef USE_SHADOWMAP\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];\n		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];\n		struct DirectionalLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_SPOT_LIGHT_SHADOWS > 0\n		struct SpotLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n		};\n		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];\n		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];\n		struct PointLightShadow {\n			float shadowIntensity;\n			float shadowBias;\n			float shadowNormalBias;\n			float shadowRadius;\n			vec2 shadowMapSize;\n			float shadowCameraNear;\n			float shadowCameraFar;\n		};\n		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];\n	#endif\n#endif";
var shadowmap_vertex = "#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )\n	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );\n	vec4 shadowWorldPosition;\n#endif\n#if defined( USE_SHADOWMAP )\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {\n			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );\n			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;\n		}\n		#pragma unroll_loop_end\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n		#pragma unroll_loop_start\n		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {\n			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );\n			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;\n		}\n		#pragma unroll_loop_end\n	#endif\n#endif\n#if NUM_SPOT_LIGHT_COORDS > 0\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {\n		shadowWorldPosition = worldPosition;\n		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;\n		#endif\n		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;\n	}\n	#pragma unroll_loop_end\n#endif";
var shadowmask_pars_fragment = "float getShadowMask() {\n	float shadow = 1.0;\n	#ifdef USE_SHADOWMAP\n	#if NUM_DIR_LIGHT_SHADOWS > 0\n	DirectionalLightShadow directionalLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {\n		directionalLight = directionalLightShadows[ i ];\n		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#if NUM_SPOT_LIGHT_SHADOWS > 0\n	SpotLightShadow spotLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {\n		spotLight = spotLightShadows[ i ];\n		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#if NUM_POINT_LIGHT_SHADOWS > 0\n	PointLightShadow pointLight;\n	#pragma unroll_loop_start\n	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {\n		pointLight = pointLightShadows[ i ];\n		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;\n	}\n	#pragma unroll_loop_end\n	#endif\n	#endif\n	return shadow;\n}";
var skinbase_vertex = "#ifdef USE_SKINNING\n	mat4 boneMatX = getBoneMatrix( skinIndex.x );\n	mat4 boneMatY = getBoneMatrix( skinIndex.y );\n	mat4 boneMatZ = getBoneMatrix( skinIndex.z );\n	mat4 boneMatW = getBoneMatrix( skinIndex.w );\n#endif";
var skinning_pars_vertex = "#ifdef USE_SKINNING\n	uniform mat4 bindMatrix;\n	uniform mat4 bindMatrixInverse;\n	uniform highp sampler2D boneTexture;\n	mat4 getBoneMatrix( const in float i ) {\n		int size = textureSize( boneTexture, 0 ).x;\n		int j = int( i ) * 4;\n		int x = j % size;\n		int y = j / size;\n		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );\n		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );\n		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );\n		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );\n		return mat4( v1, v2, v3, v4 );\n	}\n#endif";
var skinning_vertex = "#ifdef USE_SKINNING\n	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );\n	vec4 skinned = vec4( 0.0 );\n	skinned += boneMatX * skinVertex * skinWeight.x;\n	skinned += boneMatY * skinVertex * skinWeight.y;\n	skinned += boneMatZ * skinVertex * skinWeight.z;\n	skinned += boneMatW * skinVertex * skinWeight.w;\n	transformed = ( bindMatrixInverse * skinned ).xyz;\n#endif";
var skinnormal_vertex = "#ifdef USE_SKINNING\n	mat4 skinMatrix = mat4( 0.0 );\n	skinMatrix += skinWeight.x * boneMatX;\n	skinMatrix += skinWeight.y * boneMatY;\n	skinMatrix += skinWeight.z * boneMatZ;\n	skinMatrix += skinWeight.w * boneMatW;\n	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;\n	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;\n	#ifdef USE_TANGENT\n		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;\n	#endif\n#endif";
var specularmap_fragment = "float specularStrength;\n#ifdef USE_SPECULARMAP\n	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );\n	specularStrength = texelSpecular.r;\n#else\n	specularStrength = 1.0;\n#endif";
var specularmap_pars_fragment = "#ifdef USE_SPECULARMAP\n	uniform sampler2D specularMap;\n#endif";
var tonemapping_fragment = "#if defined( TONE_MAPPING )\n	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n#endif";
var tonemapping_pars_fragment = "#ifndef saturate\n#define saturate( a ) clamp( a, 0.0, 1.0 )\n#endif\nuniform float toneMappingExposure;\nvec3 LinearToneMapping( vec3 color ) {\n	return saturate( toneMappingExposure * color );\n}\nvec3 ReinhardToneMapping( vec3 color ) {\n	color *= toneMappingExposure;\n	return saturate( color / ( vec3( 1.0 ) + color ) );\n}\nvec3 CineonToneMapping( vec3 color ) {\n	color *= toneMappingExposure;\n	color = max( vec3( 0.0 ), color - 0.004 );\n	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );\n}\nvec3 RRTAndODTFit( vec3 v ) {\n	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;\n	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;\n	return a / b;\n}\nvec3 ACESFilmicToneMapping( vec3 color ) {\n	const mat3 ACESInputMat = mat3(\n		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),\n		vec3( 0.04823, 0.01566, 0.83777 )\n	);\n	const mat3 ACESOutputMat = mat3(\n		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),\n		vec3( -0.07367, -0.00605,  1.07602 )\n	);\n	color *= toneMappingExposure / 0.6;\n	color = ACESInputMat * color;\n	color = RRTAndODTFit( color );\n	color = ACESOutputMat * color;\n	return saturate( color );\n}\nconst mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(\n	vec3( 1.6605, - 0.1246, - 0.0182 ),\n	vec3( - 0.5876, 1.1329, - 0.1006 ),\n	vec3( - 0.0728, - 0.0083, 1.1187 )\n);\nconst mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(\n	vec3( 0.6274, 0.0691, 0.0164 ),\n	vec3( 0.3293, 0.9195, 0.0880 ),\n	vec3( 0.0433, 0.0113, 0.8956 )\n);\nvec3 agxDefaultContrastApprox( vec3 x ) {\n	vec3 x2 = x * x;\n	vec3 x4 = x2 * x2;\n	return + 15.5 * x4 * x2\n		- 40.14 * x4 * x\n		+ 31.96 * x4\n		- 6.868 * x2 * x\n		+ 0.4298 * x2\n		+ 0.1191 * x\n		- 0.00232;\n}\nvec3 AgXToneMapping( vec3 color ) {\n	const mat3 AgXInsetMatrix = mat3(\n		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),\n		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),\n		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )\n	);\n	const mat3 AgXOutsetMatrix = mat3(\n		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),\n		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),\n		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )\n	);\n	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;\n	color *= toneMappingExposure;\n	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;\n	color = AgXInsetMatrix * color;\n	color = max( color, 1e-10 );	color = log2( color );\n	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );\n	color = clamp( color, 0.0, 1.0 );\n	color = agxDefaultContrastApprox( color );\n	color = AgXOutsetMatrix * color;\n	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );\n	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;\n	color = clamp( color, 0.0, 1.0 );\n	return color;\n}\nvec3 NeutralToneMapping( vec3 color ) {\n	const float StartCompression = 0.8 - 0.04;\n	const float Desaturation = 0.15;\n	color *= toneMappingExposure;\n	float x = min( color.r, min( color.g, color.b ) );\n	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;\n	color -= offset;\n	float peak = max( color.r, max( color.g, color.b ) );\n	if ( peak < StartCompression ) return color;\n	float d = 1. - StartCompression;\n	float newPeak = 1. - d * d / ( peak + d - StartCompression );\n	color *= newPeak / peak;\n	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );\n	return mix( color, vec3( newPeak ), g );\n}\nvec3 CustomToneMapping( vec3 color ) { return color; }";
var transmission_fragment = "#ifdef USE_TRANSMISSION\n	material.transmission = transmission;\n	material.transmissionAlpha = 1.0;\n	material.thickness = thickness;\n	material.attenuationDistance = attenuationDistance;\n	material.attenuationColor = attenuationColor;\n	#ifdef USE_TRANSMISSIONMAP\n		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;\n	#endif\n	#ifdef USE_THICKNESSMAP\n		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;\n	#endif\n	vec3 pos = vWorldPosition;\n	vec3 v = normalize( cameraPosition - pos );\n	vec3 n = inverseTransformDirection( normal, viewMatrix );\n	vec4 transmitted = getIBLVolumeRefraction(\n		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,\n		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,\n		material.attenuationColor, material.attenuationDistance );\n	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );\n	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );\n#endif";
var transmission_pars_fragment = "#ifdef USE_TRANSMISSION\n	uniform float transmission;\n	uniform float thickness;\n	uniform float attenuationDistance;\n	uniform vec3 attenuationColor;\n	#ifdef USE_TRANSMISSIONMAP\n		uniform sampler2D transmissionMap;\n	#endif\n	#ifdef USE_THICKNESSMAP\n		uniform sampler2D thicknessMap;\n	#endif\n	uniform vec2 transmissionSamplerSize;\n	uniform sampler2D transmissionSamplerMap;\n	uniform mat4 modelMatrix;\n	uniform mat4 projectionMatrix;\n	varying vec3 vWorldPosition;\n	float w0( float a ) {\n		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );\n	}\n	float w1( float a ) {\n		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );\n	}\n	float w2( float a ){\n		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );\n	}\n	float w3( float a ) {\n		return ( 1.0 / 6.0 ) * ( a * a * a );\n	}\n	float g0( float a ) {\n		return w0( a ) + w1( a );\n	}\n	float g1( float a ) {\n		return w2( a ) + w3( a );\n	}\n	float h0( float a ) {\n		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );\n	}\n	float h1( float a ) {\n		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );\n	}\n	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {\n		uv = uv * texelSize.zw + 0.5;\n		vec2 iuv = floor( uv );\n		vec2 fuv = fract( uv );\n		float g0x = g0( fuv.x );\n		float g1x = g1( fuv.x );\n		float h0x = h0( fuv.x );\n		float h1x = h1( fuv.x );\n		float h0y = h0( fuv.y );\n		float h1y = h1( fuv.y );\n		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;\n		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;\n		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;\n		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;\n		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +\n			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );\n	}\n	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {\n		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );\n		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );\n		vec2 fLodSizeInv = 1.0 / fLodSize;\n		vec2 cLodSizeInv = 1.0 / cLodSize;\n		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );\n		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );\n		return mix( fSample, cSample, fract( lod ) );\n	}\n	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {\n		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );\n		vec3 modelScale;\n		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );\n		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );\n		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );\n		return normalize( refractionVector ) * thickness * modelScale;\n	}\n	float applyIorToRoughness( const in float roughness, const in float ior ) {\n		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );\n	}\n	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {\n		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );\n		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );\n	}\n	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {\n		if ( isinf( attenuationDistance ) ) {\n			return vec3( 1.0 );\n		} else {\n			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;\n			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;\n		}\n	}\n	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,\n		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,\n		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,\n		const in vec3 attenuationColor, const in float attenuationDistance ) {\n		vec4 transmittedLight;\n		vec3 transmittance;\n		#ifdef USE_DISPERSION\n			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;\n			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );\n			for ( int i = 0; i < 3; i ++ ) {\n				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );\n				vec3 refractedRayExit = position + transmissionRay;\n		\n				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );\n				vec2 refractionCoords = ndcPos.xy / ndcPos.w;\n				refractionCoords += 1.0;\n				refractionCoords /= 2.0;\n		\n				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );\n				transmittedLight[ i ] = transmissionSample[ i ];\n				transmittedLight.a += transmissionSample.a;\n				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];\n			}\n			transmittedLight.a /= 3.0;\n		\n		#else\n		\n			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );\n			vec3 refractedRayExit = position + transmissionRay;\n			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );\n			vec2 refractionCoords = ndcPos.xy / ndcPos.w;\n			refractionCoords += 1.0;\n			refractionCoords /= 2.0;\n			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );\n			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );\n		\n		#endif\n		vec3 attenuatedColor = transmittance * transmittedLight.rgb;\n		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );\n		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;\n		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );\n	}\n#endif";
var uv_pars_fragment = "#if defined( USE_UV ) || defined( USE_ANISOTROPY )\n	varying vec2 vUv;\n#endif\n#ifdef USE_MAP\n	varying vec2 vMapUv;\n#endif\n#ifdef USE_ALPHAMAP\n	varying vec2 vAlphaMapUv;\n#endif\n#ifdef USE_LIGHTMAP\n	varying vec2 vLightMapUv;\n#endif\n#ifdef USE_AOMAP\n	varying vec2 vAoMapUv;\n#endif\n#ifdef USE_BUMPMAP\n	varying vec2 vBumpMapUv;\n#endif\n#ifdef USE_NORMALMAP\n	varying vec2 vNormalMapUv;\n#endif\n#ifdef USE_EMISSIVEMAP\n	varying vec2 vEmissiveMapUv;\n#endif\n#ifdef USE_METALNESSMAP\n	varying vec2 vMetalnessMapUv;\n#endif\n#ifdef USE_ROUGHNESSMAP\n	varying vec2 vRoughnessMapUv;\n#endif\n#ifdef USE_ANISOTROPYMAP\n	varying vec2 vAnisotropyMapUv;\n#endif\n#ifdef USE_CLEARCOATMAP\n	varying vec2 vClearcoatMapUv;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	varying vec2 vClearcoatNormalMapUv;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	varying vec2 vClearcoatRoughnessMapUv;\n#endif\n#ifdef USE_IRIDESCENCEMAP\n	varying vec2 vIridescenceMapUv;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	varying vec2 vIridescenceThicknessMapUv;\n#endif\n#ifdef USE_SHEEN_COLORMAP\n	varying vec2 vSheenColorMapUv;\n#endif\n#ifdef USE_SHEEN_ROUGHNESSMAP\n	varying vec2 vSheenRoughnessMapUv;\n#endif\n#ifdef USE_SPECULARMAP\n	varying vec2 vSpecularMapUv;\n#endif\n#ifdef USE_SPECULAR_COLORMAP\n	varying vec2 vSpecularColorMapUv;\n#endif\n#ifdef USE_SPECULAR_INTENSITYMAP\n	varying vec2 vSpecularIntensityMapUv;\n#endif\n#ifdef USE_TRANSMISSIONMAP\n	uniform mat3 transmissionMapTransform;\n	varying vec2 vTransmissionMapUv;\n#endif\n#ifdef USE_THICKNESSMAP\n	uniform mat3 thicknessMapTransform;\n	varying vec2 vThicknessMapUv;\n#endif";
var uv_pars_vertex = "#if defined( USE_UV ) || defined( USE_ANISOTROPY )\n	varying vec2 vUv;\n#endif\n#ifdef USE_MAP\n	uniform mat3 mapTransform;\n	varying vec2 vMapUv;\n#endif\n#ifdef USE_ALPHAMAP\n	uniform mat3 alphaMapTransform;\n	varying vec2 vAlphaMapUv;\n#endif\n#ifdef USE_LIGHTMAP\n	uniform mat3 lightMapTransform;\n	varying vec2 vLightMapUv;\n#endif\n#ifdef USE_AOMAP\n	uniform mat3 aoMapTransform;\n	varying vec2 vAoMapUv;\n#endif\n#ifdef USE_BUMPMAP\n	uniform mat3 bumpMapTransform;\n	varying vec2 vBumpMapUv;\n#endif\n#ifdef USE_NORMALMAP\n	uniform mat3 normalMapTransform;\n	varying vec2 vNormalMapUv;\n#endif\n#ifdef USE_DISPLACEMENTMAP\n	uniform mat3 displacementMapTransform;\n	varying vec2 vDisplacementMapUv;\n#endif\n#ifdef USE_EMISSIVEMAP\n	uniform mat3 emissiveMapTransform;\n	varying vec2 vEmissiveMapUv;\n#endif\n#ifdef USE_METALNESSMAP\n	uniform mat3 metalnessMapTransform;\n	varying vec2 vMetalnessMapUv;\n#endif\n#ifdef USE_ROUGHNESSMAP\n	uniform mat3 roughnessMapTransform;\n	varying vec2 vRoughnessMapUv;\n#endif\n#ifdef USE_ANISOTROPYMAP\n	uniform mat3 anisotropyMapTransform;\n	varying vec2 vAnisotropyMapUv;\n#endif\n#ifdef USE_CLEARCOATMAP\n	uniform mat3 clearcoatMapTransform;\n	varying vec2 vClearcoatMapUv;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	uniform mat3 clearcoatNormalMapTransform;\n	varying vec2 vClearcoatNormalMapUv;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	uniform mat3 clearcoatRoughnessMapTransform;\n	varying vec2 vClearcoatRoughnessMapUv;\n#endif\n#ifdef USE_SHEEN_COLORMAP\n	uniform mat3 sheenColorMapTransform;\n	varying vec2 vSheenColorMapUv;\n#endif\n#ifdef USE_SHEEN_ROUGHNESSMAP\n	uniform mat3 sheenRoughnessMapTransform;\n	varying vec2 vSheenRoughnessMapUv;\n#endif\n#ifdef USE_IRIDESCENCEMAP\n	uniform mat3 iridescenceMapTransform;\n	varying vec2 vIridescenceMapUv;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	uniform mat3 iridescenceThicknessMapTransform;\n	varying vec2 vIridescenceThicknessMapUv;\n#endif\n#ifdef USE_SPECULARMAP\n	uniform mat3 specularMapTransform;\n	varying vec2 vSpecularMapUv;\n#endif\n#ifdef USE_SPECULAR_COLORMAP\n	uniform mat3 specularColorMapTransform;\n	varying vec2 vSpecularColorMapUv;\n#endif\n#ifdef USE_SPECULAR_INTENSITYMAP\n	uniform mat3 specularIntensityMapTransform;\n	varying vec2 vSpecularIntensityMapUv;\n#endif\n#ifdef USE_TRANSMISSIONMAP\n	uniform mat3 transmissionMapTransform;\n	varying vec2 vTransmissionMapUv;\n#endif\n#ifdef USE_THICKNESSMAP\n	uniform mat3 thicknessMapTransform;\n	varying vec2 vThicknessMapUv;\n#endif";
var uv_vertex = "#if defined( USE_UV ) || defined( USE_ANISOTROPY )\n	vUv = vec3( uv, 1 ).xy;\n#endif\n#ifdef USE_MAP\n	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_ALPHAMAP\n	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_LIGHTMAP\n	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_AOMAP\n	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_BUMPMAP\n	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_NORMALMAP\n	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_DISPLACEMENTMAP\n	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_EMISSIVEMAP\n	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_METALNESSMAP\n	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_ROUGHNESSMAP\n	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_ANISOTROPYMAP\n	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_CLEARCOATMAP\n	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_CLEARCOAT_NORMALMAP\n	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_CLEARCOAT_ROUGHNESSMAP\n	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_IRIDESCENCEMAP\n	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_IRIDESCENCE_THICKNESSMAP\n	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SHEEN_COLORMAP\n	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SHEEN_ROUGHNESSMAP\n	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SPECULARMAP\n	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SPECULAR_COLORMAP\n	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_SPECULAR_INTENSITYMAP\n	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_TRANSMISSIONMAP\n	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;\n#endif\n#ifdef USE_THICKNESSMAP\n	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;\n#endif";
var worldpos_vertex = "#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n	vec4 worldPosition = vec4( transformed, 1.0 );\n	#ifdef USE_BATCHING\n		worldPosition = batchingMatrix * worldPosition;\n	#endif\n	#ifdef USE_INSTANCING\n		worldPosition = instanceMatrix * worldPosition;\n	#endif\n	worldPosition = modelMatrix * worldPosition;\n#endif";
var vertex$h = "varying vec2 vUv;\nuniform mat3 uvTransform;\nvoid main() {\n	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;\n	gl_Position = vec4( position.xy, 1.0, 1.0 );\n}";
var fragment$h = "uniform sampler2D t2D;\nuniform float backgroundIntensity;\nvarying vec2 vUv;\nvoid main() {\n	vec4 texColor = texture2D( t2D, vUv );\n	#ifdef DECODE_VIDEO_TEXTURE\n		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );\n	#endif\n	texColor.rgb *= backgroundIntensity;\n	gl_FragColor = texColor;\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}";
var vertex$g = "varying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vWorldDirection = transformDirection( position, modelMatrix );\n	#include <begin_vertex>\n	#include <project_vertex>\n	gl_Position.z = gl_Position.w;\n}";
var fragment$g = "#ifdef ENVMAP_TYPE_CUBE\n	uniform samplerCube envMap;\n#elif defined( ENVMAP_TYPE_CUBE_UV )\n	uniform sampler2D envMap;\n#endif\nuniform float flipEnvMap;\nuniform float backgroundBlurriness;\nuniform float backgroundIntensity;\nuniform mat3 backgroundRotation;\nvarying vec3 vWorldDirection;\n#include <cube_uv_reflection_fragment>\nvoid main() {\n	#ifdef ENVMAP_TYPE_CUBE\n		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );\n	#elif defined( ENVMAP_TYPE_CUBE_UV )\n		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );\n	#else\n		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );\n	#endif\n	texColor.rgb *= backgroundIntensity;\n	gl_FragColor = texColor;\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}";
var vertex$f = "varying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vWorldDirection = transformDirection( position, modelMatrix );\n	#include <begin_vertex>\n	#include <project_vertex>\n	gl_Position.z = gl_Position.w;\n}";
var fragment$f = "uniform samplerCube tCube;\nuniform float tFlip;\nuniform float opacity;\nvarying vec3 vWorldDirection;\nvoid main() {\n	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );\n	gl_FragColor = texColor;\n	gl_FragColor.a *= opacity;\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}";
var vertex$e = "#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vHighPrecisionZW;\nvoid main() {\n	#include <uv_vertex>\n	#include <batching_vertex>\n	#include <skinbase_vertex>\n	#include <morphinstance_vertex>\n	#ifdef USE_DISPLACEMENTMAP\n		#include <beginnormal_vertex>\n		#include <morphnormal_vertex>\n		#include <skinnormal_vertex>\n	#endif\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vHighPrecisionZW = gl_Position.zw;\n}";
var fragment$e = "#if DEPTH_PACKING == 3200\n	uniform float opacity;\n#endif\n#include <common>\n#include <packing>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvarying vec2 vHighPrecisionZW;\nvoid main() {\n	vec4 diffuseColor = vec4( 1.0 );\n	#include <clipping_planes_fragment>\n	#if DEPTH_PACKING == 3200\n		diffuseColor.a = opacity;\n	#endif\n	#include <map_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <logdepthbuf_fragment>\n	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;\n	#if DEPTH_PACKING == 3200\n		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );\n	#elif DEPTH_PACKING == 3201\n		gl_FragColor = packDepthToRGBA( fragCoordZ );\n	#elif DEPTH_PACKING == 3202\n		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );\n	#elif DEPTH_PACKING == 3203\n		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );\n	#endif\n}";
var vertex$d = "#define DISTANCE\nvarying vec3 vWorldPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <batching_vertex>\n	#include <skinbase_vertex>\n	#include <morphinstance_vertex>\n	#ifdef USE_DISPLACEMENTMAP\n		#include <beginnormal_vertex>\n		#include <morphnormal_vertex>\n		#include <skinnormal_vertex>\n	#endif\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <worldpos_vertex>\n	#include <clipping_planes_vertex>\n	vWorldPosition = worldPosition.xyz;\n}";
var fragment$d = "#define DISTANCE\nuniform vec3 referencePosition;\nuniform float nearDistance;\nuniform float farDistance;\nvarying vec3 vWorldPosition;\n#include <common>\n#include <packing>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main () {\n	vec4 diffuseColor = vec4( 1.0 );\n	#include <clipping_planes_fragment>\n	#include <map_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	float dist = length( vWorldPosition - referencePosition );\n	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );\n	dist = saturate( dist );\n	gl_FragColor = packDepthToRGBA( dist );\n}";
var vertex$c = "varying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vWorldDirection = transformDirection( position, modelMatrix );\n	#include <begin_vertex>\n	#include <project_vertex>\n}";
var fragment$c = "uniform sampler2D tEquirect;\nvarying vec3 vWorldDirection;\n#include <common>\nvoid main() {\n	vec3 direction = normalize( vWorldDirection );\n	vec2 sampleUV = equirectUv( direction );\n	gl_FragColor = texture2D( tEquirect, sampleUV );\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n}";
var vertex$b = "uniform float scale;\nattribute float lineDistance;\nvarying float vLineDistance;\n#include <common>\n#include <uv_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	vLineDistance = scale * lineDistance;\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <fog_vertex>\n}";
var fragment$b = "uniform vec3 diffuse;\nuniform float opacity;\nuniform float dashSize;\nuniform float totalSize;\nvarying float vLineDistance;\n#include <common>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	if ( mod( vLineDistance, totalSize ) > dashSize ) {\n		discard;\n	}\n	vec3 outgoingLight = vec3( 0.0 );\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	outgoingLight = diffuseColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n}";
var vertex$a = "#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <envmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )\n		#include <beginnormal_vertex>\n		#include <morphnormal_vertex>\n		#include <skinbase_vertex>\n		#include <skinnormal_vertex>\n		#include <defaultnormal_vertex>\n	#endif\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <worldpos_vertex>\n	#include <envmap_vertex>\n	#include <fog_vertex>\n}";
var fragment$a = "uniform vec3 diffuse;\nuniform float opacity;\n#ifndef FLAT_SHADED\n	varying vec3 vNormal;\n#endif\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_pars_fragment>\n#include <fog_pars_fragment>\n#include <specularmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <specularmap_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	#ifdef USE_LIGHTMAP\n		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );\n		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;\n	#else\n		reflectedLight.indirectDiffuse += vec3( 1.0 );\n	#endif\n	#include <aomap_fragment>\n	reflectedLight.indirectDiffuse *= diffuseColor.rgb;\n	vec3 outgoingLight = reflectedLight.indirectDiffuse;\n	#include <envmap_fragment>\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}";
var vertex$9 = "#define LAMBERT\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <envmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <envmap_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}";
var fragment$9 = "#define LAMBERT\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform float opacity;\n#include <common>\n#include <packing>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_pars_fragment>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_lambert_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <specularmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <specularmap_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_lambert_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n	#include <envmap_fragment>\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}";
var vertex$8 = "#define MATCAP\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <color_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <fog_vertex>\n	vViewPosition = - mvPosition.xyz;\n}";
var fragment$8 = "#define MATCAP\nuniform vec3 diffuse;\nuniform float opacity;\nuniform sampler2D matcap;\nvarying vec3 vViewPosition;\n#include <common>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <fog_pars_fragment>\n#include <normal_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	vec3 viewDir = normalize( vViewPosition );\n	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );\n	vec3 y = cross( viewDir, x );\n	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;\n	#ifdef USE_MATCAP\n		vec4 matcapColor = texture2D( matcap, uv );\n	#else\n		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );\n	#endif\n	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}";
var vertex$7 = "#define NORMAL\n#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )\n	varying vec3 vViewPosition;\n#endif\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphinstance_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )\n	vViewPosition = - mvPosition.xyz;\n#endif\n}";
var fragment$7 = "#define NORMAL\nuniform float opacity;\n#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )\n	varying vec3 vViewPosition;\n#endif\n#include <packing>\n#include <uv_pars_fragment>\n#include <normal_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );\n	#include <clipping_planes_fragment>\n	#include <logdepthbuf_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );\n	#ifdef OPAQUE\n		gl_FragColor.a = 1.0;\n	#endif\n}";
var vertex$6 = "#define PHONG\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <envmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphinstance_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <envmap_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}";
var fragment$6 = "#define PHONG\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform vec3 specular;\nuniform float shininess;\nuniform float opacity;\n#include <common>\n#include <packing>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_pars_fragment>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_phong_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <specularmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <specularmap_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_phong_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;\n	#include <envmap_fragment>\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}";
var vertex$5 = "#define STANDARD\nvarying vec3 vViewPosition;\n#ifdef USE_TRANSMISSION\n	varying vec3 vWorldPosition;\n#endif\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n#ifdef USE_TRANSMISSION\n	vWorldPosition = worldPosition.xyz;\n#endif\n}";
var fragment$5 = "#define STANDARD\n#ifdef PHYSICAL\n	#define IOR\n	#define USE_SPECULAR\n#endif\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform float roughness;\nuniform float metalness;\nuniform float opacity;\n#ifdef IOR\n	uniform float ior;\n#endif\n#ifdef USE_SPECULAR\n	uniform float specularIntensity;\n	uniform vec3 specularColor;\n	#ifdef USE_SPECULAR_COLORMAP\n		uniform sampler2D specularColorMap;\n	#endif\n	#ifdef USE_SPECULAR_INTENSITYMAP\n		uniform sampler2D specularIntensityMap;\n	#endif\n#endif\n#ifdef USE_CLEARCOAT\n	uniform float clearcoat;\n	uniform float clearcoatRoughness;\n#endif\n#ifdef USE_DISPERSION\n	uniform float dispersion;\n#endif\n#ifdef USE_IRIDESCENCE\n	uniform float iridescence;\n	uniform float iridescenceIOR;\n	uniform float iridescenceThicknessMinimum;\n	uniform float iridescenceThicknessMaximum;\n#endif\n#ifdef USE_SHEEN\n	uniform vec3 sheenColor;\n	uniform float sheenRoughness;\n	#ifdef USE_SHEEN_COLORMAP\n		uniform sampler2D sheenColorMap;\n	#endif\n	#ifdef USE_SHEEN_ROUGHNESSMAP\n		uniform sampler2D sheenRoughnessMap;\n	#endif\n#endif\n#ifdef USE_ANISOTROPY\n	uniform vec2 anisotropyVector;\n	#ifdef USE_ANISOTROPYMAP\n		uniform sampler2D anisotropyMap;\n	#endif\n#endif\nvarying vec3 vViewPosition;\n#include <common>\n#include <packing>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <iridescence_fragment>\n#include <cube_uv_reflection_fragment>\n#include <envmap_common_pars_fragment>\n#include <envmap_physical_pars_fragment>\n#include <fog_pars_fragment>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_physical_pars_fragment>\n#include <transmission_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <clearcoat_pars_fragment>\n#include <iridescence_pars_fragment>\n#include <roughnessmap_pars_fragment>\n#include <metalnessmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <roughnessmap_fragment>\n	#include <metalnessmap_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <clearcoat_normal_fragment_begin>\n	#include <clearcoat_normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_physical_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\n	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n	#include <transmission_fragment>\n	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;\n	#ifdef USE_SHEEN\n		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );\n		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;\n	#endif\n	#ifdef USE_CLEARCOAT\n		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );\n		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );\n		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;\n	#endif\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}";
var vertex$4 = "#define TOON\nvarying vec3 vViewPosition;\n#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>\n#include <displacementmap_pars_vertex>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <normal_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <shadowmap_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <normal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <displacementmap_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	vViewPosition = - mvPosition.xyz;\n	#include <worldpos_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}";
var fragment$4 = "#define TOON\nuniform vec3 diffuse;\nuniform vec3 emissive;\nuniform float opacity;\n#include <common>\n#include <packing>\n#include <dithering_pars_fragment>\n#include <color_pars_fragment>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <aomap_pars_fragment>\n#include <lightmap_pars_fragment>\n#include <emissivemap_pars_fragment>\n#include <gradientmap_pars_fragment>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <normal_pars_fragment>\n#include <lights_toon_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <bumpmap_pars_fragment>\n#include <normalmap_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );\n	vec3 totalEmissiveRadiance = emissive;\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <color_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	#include <normal_fragment_begin>\n	#include <normal_fragment_maps>\n	#include <emissivemap_fragment>\n	#include <lights_toon_fragment>\n	#include <lights_fragment_begin>\n	#include <lights_fragment_maps>\n	#include <lights_fragment_end>\n	#include <aomap_fragment>\n	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n	#include <dithering_fragment>\n}";
var vertex$3 = "uniform float size;\nuniform float scale;\n#include <common>\n#include <color_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\n#ifdef USE_POINTS_UV\n	varying vec2 vUv;\n	uniform mat3 uvTransform;\n#endif\nvoid main() {\n	#ifdef USE_POINTS_UV\n		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;\n	#endif\n	#include <color_vertex>\n	#include <morphinstance_vertex>\n	#include <morphcolor_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <project_vertex>\n	gl_PointSize = size;\n	#ifdef USE_SIZEATTENUATION\n		bool isPerspective = isPerspectiveMatrix( projectionMatrix );\n		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );\n	#endif\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <worldpos_vertex>\n	#include <fog_vertex>\n}";
var fragment$3 = "uniform vec3 diffuse;\nuniform float opacity;\n#include <common>\n#include <color_pars_fragment>\n#include <map_particle_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	vec3 outgoingLight = vec3( 0.0 );\n	#include <logdepthbuf_fragment>\n	#include <map_particle_fragment>\n	#include <color_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	outgoingLight = diffuseColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n	#include <premultiplied_alpha_fragment>\n}";
var vertex$2 = "#include <common>\n#include <batching_pars_vertex>\n#include <fog_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <shadowmap_pars_vertex>\nvoid main() {\n	#include <batching_vertex>\n	#include <beginnormal_vertex>\n	#include <morphinstance_vertex>\n	#include <morphnormal_vertex>\n	#include <skinbase_vertex>\n	#include <skinnormal_vertex>\n	#include <defaultnormal_vertex>\n	#include <begin_vertex>\n	#include <morphtarget_vertex>\n	#include <skinning_vertex>\n	#include <project_vertex>\n	#include <logdepthbuf_vertex>\n	#include <worldpos_vertex>\n	#include <shadowmap_vertex>\n	#include <fog_vertex>\n}";
var fragment$2 = "uniform vec3 color;\nuniform float opacity;\n#include <common>\n#include <packing>\n#include <fog_pars_fragment>\n#include <bsdfs>\n#include <lights_pars_begin>\n#include <logdepthbuf_pars_fragment>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nvoid main() {\n	#include <logdepthbuf_fragment>\n	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n}";
var vertex$1 = "uniform float rotation;\nuniform vec2 center;\n#include <common>\n#include <uv_pars_vertex>\n#include <fog_pars_vertex>\n#include <logdepthbuf_pars_vertex>\n#include <clipping_planes_pars_vertex>\nvoid main() {\n	#include <uv_vertex>\n	vec4 mvPosition = modelViewMatrix[ 3 ];\n	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );\n	#ifndef USE_SIZEATTENUATION\n		bool isPerspective = isPerspectiveMatrix( projectionMatrix );\n		if ( isPerspective ) scale *= - mvPosition.z;\n	#endif\n	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;\n	vec2 rotatedPosition;\n	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;\n	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;\n	mvPosition.xy += rotatedPosition;\n	gl_Position = projectionMatrix * mvPosition;\n	#include <logdepthbuf_vertex>\n	#include <clipping_planes_vertex>\n	#include <fog_vertex>\n}";
var fragment$1 = "uniform vec3 diffuse;\nuniform float opacity;\n#include <common>\n#include <uv_pars_fragment>\n#include <map_pars_fragment>\n#include <alphamap_pars_fragment>\n#include <alphatest_pars_fragment>\n#include <alphahash_pars_fragment>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n#include <clipping_planes_pars_fragment>\nvoid main() {\n	vec4 diffuseColor = vec4( diffuse, opacity );\n	#include <clipping_planes_fragment>\n	vec3 outgoingLight = vec3( 0.0 );\n	#include <logdepthbuf_fragment>\n	#include <map_fragment>\n	#include <alphamap_fragment>\n	#include <alphatest_fragment>\n	#include <alphahash_fragment>\n	outgoingLight = diffuseColor.rgb;\n	#include <opaque_fragment>\n	#include <tonemapping_fragment>\n	#include <colorspace_fragment>\n	#include <fog_fragment>\n}";
var ShaderChunk = {
  alphahash_fragment,
  alphahash_pars_fragment,
  alphamap_fragment,
  alphamap_pars_fragment,
  alphatest_fragment,
  alphatest_pars_fragment,
  aomap_fragment,
  aomap_pars_fragment,
  batching_pars_vertex,
  batching_vertex,
  begin_vertex,
  beginnormal_vertex,
  bsdfs,
  iridescence_fragment,
  bumpmap_pars_fragment,
  clipping_planes_fragment,
  clipping_planes_pars_fragment,
  clipping_planes_pars_vertex,
  clipping_planes_vertex,
  color_fragment,
  color_pars_fragment,
  color_pars_vertex,
  color_vertex,
  common,
  cube_uv_reflection_fragment,
  defaultnormal_vertex,
  displacementmap_pars_vertex,
  displacementmap_vertex,
  emissivemap_fragment,
  emissivemap_pars_fragment,
  colorspace_fragment,
  colorspace_pars_fragment,
  envmap_fragment,
  envmap_common_pars_fragment,
  envmap_pars_fragment,
  envmap_pars_vertex,
  envmap_physical_pars_fragment,
  envmap_vertex,
  fog_vertex,
  fog_pars_vertex,
  fog_fragment,
  fog_pars_fragment,
  gradientmap_pars_fragment,
  lightmap_pars_fragment,
  lights_lambert_fragment,
  lights_lambert_pars_fragment,
  lights_pars_begin,
  lights_toon_fragment,
  lights_toon_pars_fragment,
  lights_phong_fragment,
  lights_phong_pars_fragment,
  lights_physical_fragment,
  lights_physical_pars_fragment,
  lights_fragment_begin,
  lights_fragment_maps,
  lights_fragment_end,
  logdepthbuf_fragment,
  logdepthbuf_pars_fragment,
  logdepthbuf_pars_vertex,
  logdepthbuf_vertex,
  map_fragment,
  map_pars_fragment,
  map_particle_fragment,
  map_particle_pars_fragment,
  metalnessmap_fragment,
  metalnessmap_pars_fragment,
  morphinstance_vertex,
  morphcolor_vertex,
  morphnormal_vertex,
  morphtarget_pars_vertex,
  morphtarget_vertex,
  normal_fragment_begin,
  normal_fragment_maps,
  normal_pars_fragment,
  normal_pars_vertex,
  normal_vertex,
  normalmap_pars_fragment,
  clearcoat_normal_fragment_begin,
  clearcoat_normal_fragment_maps,
  clearcoat_pars_fragment,
  iridescence_pars_fragment,
  opaque_fragment,
  packing,
  premultiplied_alpha_fragment,
  project_vertex,
  dithering_fragment,
  dithering_pars_fragment,
  roughnessmap_fragment,
  roughnessmap_pars_fragment,
  shadowmap_pars_fragment,
  shadowmap_pars_vertex,
  shadowmap_vertex,
  shadowmask_pars_fragment,
  skinbase_vertex,
  skinning_pars_vertex,
  skinning_vertex,
  skinnormal_vertex,
  specularmap_fragment,
  specularmap_pars_fragment,
  tonemapping_fragment,
  tonemapping_pars_fragment,
  transmission_fragment,
  transmission_pars_fragment,
  uv_pars_fragment,
  uv_pars_vertex,
  uv_vertex,
  worldpos_vertex,
  background_vert: vertex$h,
  background_frag: fragment$h,
  backgroundCube_vert: vertex$g,
  backgroundCube_frag: fragment$g,
  cube_vert: vertex$f,
  cube_frag: fragment$f,
  depth_vert: vertex$e,
  depth_frag: fragment$e,
  distanceRGBA_vert: vertex$d,
  distanceRGBA_frag: fragment$d,
  equirect_vert: vertex$c,
  equirect_frag: fragment$c,
  linedashed_vert: vertex$b,
  linedashed_frag: fragment$b,
  meshbasic_vert: vertex$a,
  meshbasic_frag: fragment$a,
  meshlambert_vert: vertex$9,
  meshlambert_frag: fragment$9,
  meshmatcap_vert: vertex$8,
  meshmatcap_frag: fragment$8,
  meshnormal_vert: vertex$7,
  meshnormal_frag: fragment$7,
  meshphong_vert: vertex$6,
  meshphong_frag: fragment$6,
  meshphysical_vert: vertex$5,
  meshphysical_frag: fragment$5,
  meshtoon_vert: vertex$4,
  meshtoon_frag: fragment$4,
  points_vert: vertex$3,
  points_frag: fragment$3,
  shadow_vert: vertex$2,
  shadow_frag: fragment$2,
  sprite_vert: vertex$1,
  sprite_frag: fragment$1
};
var UniformsLib = {
  common: {
    diffuse: { value: /* @__PURE__ */ new Color(16777215) },
    opacity: { value: 1 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Matrix3() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Matrix3() },
    alphaTest: { value: 0 }
  },
  specularmap: {
    specularMap: { value: null },
    specularMapTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  envmap: {
    envMap: { value: null },
    envMapRotation: { value: /* @__PURE__ */ new Matrix3() },
    flipEnvMap: { value: -1 },
    reflectivity: { value: 1 },
    // basic, lambert, phong
    ior: { value: 1.5 },
    // physical
    refractionRatio: { value: 0.98 }
    // basic, lambert, phong
  },
  aomap: {
    aoMap: { value: null },
    aoMapIntensity: { value: 1 },
    aoMapTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  lightmap: {
    lightMap: { value: null },
    lightMapIntensity: { value: 1 },
    lightMapTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  bumpmap: {
    bumpMap: { value: null },
    bumpMapTransform: { value: /* @__PURE__ */ new Matrix3() },
    bumpScale: { value: 1 }
  },
  normalmap: {
    normalMap: { value: null },
    normalMapTransform: { value: /* @__PURE__ */ new Matrix3() },
    normalScale: { value: /* @__PURE__ */ new Vector2(1, 1) }
  },
  displacementmap: {
    displacementMap: { value: null },
    displacementMapTransform: { value: /* @__PURE__ */ new Matrix3() },
    displacementScale: { value: 1 },
    displacementBias: { value: 0 }
  },
  emissivemap: {
    emissiveMap: { value: null },
    emissiveMapTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  metalnessmap: {
    metalnessMap: { value: null },
    metalnessMapTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  roughnessmap: {
    roughnessMap: { value: null },
    roughnessMapTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  gradientmap: {
    gradientMap: { value: null }
  },
  fog: {
    fogDensity: { value: 25e-5 },
    fogNear: { value: 1 },
    fogFar: { value: 2e3 },
    fogColor: { value: /* @__PURE__ */ new Color(16777215) }
  },
  lights: {
    ambientLightColor: { value: [] },
    lightProbe: { value: [] },
    directionalLights: { value: [], properties: {
      direction: {},
      color: {}
    } },
    directionalLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {}
    } },
    directionalShadowMap: { value: [] },
    directionalShadowMatrix: { value: [] },
    spotLights: { value: [], properties: {
      color: {},
      position: {},
      direction: {},
      distance: {},
      coneCos: {},
      penumbraCos: {},
      decay: {}
    } },
    spotLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {}
    } },
    spotLightMap: { value: [] },
    spotShadowMap: { value: [] },
    spotLightMatrix: { value: [] },
    pointLights: { value: [], properties: {
      color: {},
      position: {},
      decay: {},
      distance: {}
    } },
    pointLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {},
      shadowCameraNear: {},
      shadowCameraFar: {}
    } },
    pointShadowMap: { value: [] },
    pointShadowMatrix: { value: [] },
    hemisphereLights: { value: [], properties: {
      direction: {},
      skyColor: {},
      groundColor: {}
    } },
    // TODO (abelnation): RectAreaLight BRDF data needs to be moved from example to main src
    rectAreaLights: { value: [], properties: {
      color: {},
      position: {},
      width: {},
      height: {}
    } },
    ltc_1: { value: null },
    ltc_2: { value: null }
  },
  points: {
    diffuse: { value: /* @__PURE__ */ new Color(16777215) },
    opacity: { value: 1 },
    size: { value: 1 },
    scale: { value: 1 },
    map: { value: null },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Matrix3() },
    alphaTest: { value: 0 },
    uvTransform: { value: /* @__PURE__ */ new Matrix3() }
  },
  sprite: {
    diffuse: { value: /* @__PURE__ */ new Color(16777215) },
    opacity: { value: 1 },
    center: { value: /* @__PURE__ */ new Vector2(0.5, 0.5) },
    rotation: { value: 0 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Matrix3() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Matrix3() },
    alphaTest: { value: 0 }
  }
};
var ShaderLib = {
  basic: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.specularmap,
      UniformsLib.envmap,
      UniformsLib.aomap,
      UniformsLib.lightmap,
      UniformsLib.fog
    ]),
    vertexShader: ShaderChunk.meshbasic_vert,
    fragmentShader: ShaderChunk.meshbasic_frag
  },
  lambert: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.specularmap,
      UniformsLib.envmap,
      UniformsLib.aomap,
      UniformsLib.lightmap,
      UniformsLib.emissivemap,
      UniformsLib.bumpmap,
      UniformsLib.normalmap,
      UniformsLib.displacementmap,
      UniformsLib.fog,
      UniformsLib.lights,
      {
        emissive: { value: /* @__PURE__ */ new Color(0) }
      }
    ]),
    vertexShader: ShaderChunk.meshlambert_vert,
    fragmentShader: ShaderChunk.meshlambert_frag
  },
  phong: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.specularmap,
      UniformsLib.envmap,
      UniformsLib.aomap,
      UniformsLib.lightmap,
      UniformsLib.emissivemap,
      UniformsLib.bumpmap,
      UniformsLib.normalmap,
      UniformsLib.displacementmap,
      UniformsLib.fog,
      UniformsLib.lights,
      {
        emissive: { value: /* @__PURE__ */ new Color(0) },
        specular: { value: /* @__PURE__ */ new Color(1118481) },
        shininess: { value: 30 }
      }
    ]),
    vertexShader: ShaderChunk.meshphong_vert,
    fragmentShader: ShaderChunk.meshphong_frag
  },
  standard: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.envmap,
      UniformsLib.aomap,
      UniformsLib.lightmap,
      UniformsLib.emissivemap,
      UniformsLib.bumpmap,
      UniformsLib.normalmap,
      UniformsLib.displacementmap,
      UniformsLib.roughnessmap,
      UniformsLib.metalnessmap,
      UniformsLib.fog,
      UniformsLib.lights,
      {
        emissive: { value: /* @__PURE__ */ new Color(0) },
        roughness: { value: 1 },
        metalness: { value: 0 },
        envMapIntensity: { value: 1 }
      }
    ]),
    vertexShader: ShaderChunk.meshphysical_vert,
    fragmentShader: ShaderChunk.meshphysical_frag
  },
  toon: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.aomap,
      UniformsLib.lightmap,
      UniformsLib.emissivemap,
      UniformsLib.bumpmap,
      UniformsLib.normalmap,
      UniformsLib.displacementmap,
      UniformsLib.gradientmap,
      UniformsLib.fog,
      UniformsLib.lights,
      {
        emissive: { value: /* @__PURE__ */ new Color(0) }
      }
    ]),
    vertexShader: ShaderChunk.meshtoon_vert,
    fragmentShader: ShaderChunk.meshtoon_frag
  },
  matcap: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.bumpmap,
      UniformsLib.normalmap,
      UniformsLib.displacementmap,
      UniformsLib.fog,
      {
        matcap: { value: null }
      }
    ]),
    vertexShader: ShaderChunk.meshmatcap_vert,
    fragmentShader: ShaderChunk.meshmatcap_frag
  },
  points: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.points,
      UniformsLib.fog
    ]),
    vertexShader: ShaderChunk.points_vert,
    fragmentShader: ShaderChunk.points_frag
  },
  dashed: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.fog,
      {
        scale: { value: 1 },
        dashSize: { value: 1 },
        totalSize: { value: 2 }
      }
    ]),
    vertexShader: ShaderChunk.linedashed_vert,
    fragmentShader: ShaderChunk.linedashed_frag
  },
  depth: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.displacementmap
    ]),
    vertexShader: ShaderChunk.depth_vert,
    fragmentShader: ShaderChunk.depth_frag
  },
  normal: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.bumpmap,
      UniformsLib.normalmap,
      UniformsLib.displacementmap,
      {
        opacity: { value: 1 }
      }
    ]),
    vertexShader: ShaderChunk.meshnormal_vert,
    fragmentShader: ShaderChunk.meshnormal_frag
  },
  sprite: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.sprite,
      UniformsLib.fog
    ]),
    vertexShader: ShaderChunk.sprite_vert,
    fragmentShader: ShaderChunk.sprite_frag
  },
  background: {
    uniforms: {
      uvTransform: { value: /* @__PURE__ */ new Matrix3() },
      t2D: { value: null },
      backgroundIntensity: { value: 1 }
    },
    vertexShader: ShaderChunk.background_vert,
    fragmentShader: ShaderChunk.background_frag
  },
  backgroundCube: {
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 },
      backgroundBlurriness: { value: 0 },
      backgroundIntensity: { value: 1 },
      backgroundRotation: { value: /* @__PURE__ */ new Matrix3() }
    },
    vertexShader: ShaderChunk.backgroundCube_vert,
    fragmentShader: ShaderChunk.backgroundCube_frag
  },
  cube: {
    uniforms: {
      tCube: { value: null },
      tFlip: { value: -1 },
      opacity: { value: 1 }
    },
    vertexShader: ShaderChunk.cube_vert,
    fragmentShader: ShaderChunk.cube_frag
  },
  equirect: {
    uniforms: {
      tEquirect: { value: null }
    },
    vertexShader: ShaderChunk.equirect_vert,
    fragmentShader: ShaderChunk.equirect_frag
  },
  distanceRGBA: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.common,
      UniformsLib.displacementmap,
      {
        referencePosition: { value: /* @__PURE__ */ new Vector3() },
        nearDistance: { value: 1 },
        farDistance: { value: 1e3 }
      }
    ]),
    vertexShader: ShaderChunk.distanceRGBA_vert,
    fragmentShader: ShaderChunk.distanceRGBA_frag
  },
  shadow: {
    uniforms: /* @__PURE__ */ mergeUniforms([
      UniformsLib.lights,
      UniformsLib.fog,
      {
        color: { value: /* @__PURE__ */ new Color(0) },
        opacity: { value: 1 }
      }
    ]),
    vertexShader: ShaderChunk.shadow_vert,
    fragmentShader: ShaderChunk.shadow_frag
  }
};
ShaderLib.physical = {
  uniforms: /* @__PURE__ */ mergeUniforms([
    ShaderLib.standard.uniforms,
    {
      clearcoat: { value: 0 },
      clearcoatMap: { value: null },
      clearcoatMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      clearcoatNormalMap: { value: null },
      clearcoatNormalMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      clearcoatNormalScale: { value: /* @__PURE__ */ new Vector2(1, 1) },
      clearcoatRoughness: { value: 0 },
      clearcoatRoughnessMap: { value: null },
      clearcoatRoughnessMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      dispersion: { value: 0 },
      iridescence: { value: 0 },
      iridescenceMap: { value: null },
      iridescenceMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      iridescenceIOR: { value: 1.3 },
      iridescenceThicknessMinimum: { value: 100 },
      iridescenceThicknessMaximum: { value: 400 },
      iridescenceThicknessMap: { value: null },
      iridescenceThicknessMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      sheen: { value: 0 },
      sheenColor: { value: /* @__PURE__ */ new Color(0) },
      sheenColorMap: { value: null },
      sheenColorMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      sheenRoughness: { value: 1 },
      sheenRoughnessMap: { value: null },
      sheenRoughnessMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      transmission: { value: 0 },
      transmissionMap: { value: null },
      transmissionMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      transmissionSamplerSize: { value: /* @__PURE__ */ new Vector2() },
      transmissionSamplerMap: { value: null },
      thickness: { value: 0 },
      thicknessMap: { value: null },
      thicknessMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      attenuationDistance: { value: 0 },
      attenuationColor: { value: /* @__PURE__ */ new Color(0) },
      specularColor: { value: /* @__PURE__ */ new Color(1, 1, 1) },
      specularColorMap: { value: null },
      specularColorMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      specularIntensity: { value: 1 },
      specularIntensityMap: { value: null },
      specularIntensityMapTransform: { value: /* @__PURE__ */ new Matrix3() },
      anisotropyVector: { value: /* @__PURE__ */ new Vector2() },
      anisotropyMap: { value: null },
      anisotropyMapTransform: { value: /* @__PURE__ */ new Matrix3() }
    }
  ]),
  vertexShader: ShaderChunk.meshphysical_vert,
  fragmentShader: ShaderChunk.meshphysical_frag
};
var PHI = (1 + Math.sqrt(5)) / 2;
var INV_PHI = 1 / PHI;
var _axisDirections = [
  /* @__PURE__ */ new Vector3(-PHI, INV_PHI, 0),
  /* @__PURE__ */ new Vector3(PHI, INV_PHI, 0),
  /* @__PURE__ */ new Vector3(-INV_PHI, 0, PHI),
  /* @__PURE__ */ new Vector3(INV_PHI, 0, PHI),
  /* @__PURE__ */ new Vector3(0, PHI, -INV_PHI),
  /* @__PURE__ */ new Vector3(0, PHI, INV_PHI),
  /* @__PURE__ */ new Vector3(-1, 1, -1),
  /* @__PURE__ */ new Vector3(1, 1, -1),
  /* @__PURE__ */ new Vector3(-1, 1, 1),
  /* @__PURE__ */ new Vector3(1, 1, 1)
];
var mat4array = new Float32Array(16);
var mat3array = new Float32Array(9);
var mat2array = new Float32Array(4);
var reversedFuncs = {
  [NeverDepth]: AlwaysDepth,
  [LessDepth]: GreaterDepth,
  [EqualDepth]: NotEqualDepth,
  [LessEqualDepth]: GreaterEqualDepth,
  [AlwaysDepth]: NeverDepth,
  [GreaterDepth]: LessDepth,
  [NotEqualDepth]: EqualDepth,
  [GreaterEqualDepth]: LessEqualDepth
};
var Curve = class {
  constructor() {
    this.type = "Curve";
    this.arcLengthDivisions = 200;
  }
  // Virtual base class method to overwrite and implement in subclasses
  //	- t [0 .. 1]
  getPoint() {
    console.warn("THREE.Curve: .getPoint() not implemented.");
    return null;
  }
  // Get point at relative position in curve according to arc length
  // - u [0 .. 1]
  getPointAt(u, optionalTarget) {
    const t = this.getUtoTmapping(u);
    return this.getPoint(t, optionalTarget);
  }
  // Get sequence of points using getPoint( t )
  getPoints(divisions = 5) {
    const points = [];
    for (let d = 0; d <= divisions; d++) {
      points.push(this.getPoint(d / divisions));
    }
    return points;
  }
  // Get sequence of points using getPointAt( u )
  getSpacedPoints(divisions = 5) {
    const points = [];
    for (let d = 0; d <= divisions; d++) {
      points.push(this.getPointAt(d / divisions));
    }
    return points;
  }
  // Get total curve arc length
  getLength() {
    const lengths = this.getLengths();
    return lengths[lengths.length - 1];
  }
  // Get list of cumulative segment lengths
  getLengths(divisions = this.arcLengthDivisions) {
    if (this.cacheArcLengths && this.cacheArcLengths.length === divisions + 1 && !this.needsUpdate) {
      return this.cacheArcLengths;
    }
    this.needsUpdate = false;
    const cache = [];
    let current, last2 = this.getPoint(0);
    let sum = 0;
    cache.push(0);
    for (let p = 1; p <= divisions; p++) {
      current = this.getPoint(p / divisions);
      sum += current.distanceTo(last2);
      cache.push(sum);
      last2 = current;
    }
    this.cacheArcLengths = cache;
    return cache;
  }
  updateArcLengths() {
    this.needsUpdate = true;
    this.getLengths();
  }
  // Given u ( 0 .. 1 ), get a t to find p. This gives you points which are equidistant
  getUtoTmapping(u, distance) {
    const arcLengths = this.getLengths();
    let i = 0;
    const il = arcLengths.length;
    let targetArcLength;
    if (distance) {
      targetArcLength = distance;
    } else {
      targetArcLength = u * arcLengths[il - 1];
    }
    let low = 0, high = il - 1, comparison;
    while (low <= high) {
      i = Math.floor(low + (high - low) / 2);
      comparison = arcLengths[i] - targetArcLength;
      if (comparison < 0) {
        low = i + 1;
      } else if (comparison > 0) {
        high = i - 1;
      } else {
        high = i;
        break;
      }
    }
    i = high;
    if (arcLengths[i] === targetArcLength) {
      return i / (il - 1);
    }
    const lengthBefore = arcLengths[i];
    const lengthAfter = arcLengths[i + 1];
    const segmentLength = lengthAfter - lengthBefore;
    const segmentFraction = (targetArcLength - lengthBefore) / segmentLength;
    const t = (i + segmentFraction) / (il - 1);
    return t;
  }
  // Returns a unit vector tangent at t
  // In case any sub curve does not implement its tangent derivation,
  // 2 points a small delta apart will be used to find its gradient
  // which seems to give a reasonable approximation
  getTangent(t, optionalTarget) {
    const delta = 1e-4;
    let t1 = t - delta;
    let t2 = t + delta;
    if (t1 < 0) t1 = 0;
    if (t2 > 1) t2 = 1;
    const pt1 = this.getPoint(t1);
    const pt2 = this.getPoint(t2);
    const tangent = optionalTarget || (pt1.isVector2 ? new Vector2() : new Vector3());
    tangent.copy(pt2).sub(pt1).normalize();
    return tangent;
  }
  getTangentAt(u, optionalTarget) {
    const t = this.getUtoTmapping(u);
    return this.getTangent(t, optionalTarget);
  }
  computeFrenetFrames(segments, closed) {
    const normal = new Vector3();
    const tangents = [];
    const normals = [];
    const binormals = [];
    const vec = new Vector3();
    const mat = new Matrix4();
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      tangents[i] = this.getTangentAt(u, new Vector3());
    }
    normals[0] = new Vector3();
    binormals[0] = new Vector3();
    let min = Number.MAX_VALUE;
    const tx = Math.abs(tangents[0].x);
    const ty = Math.abs(tangents[0].y);
    const tz = Math.abs(tangents[0].z);
    if (tx <= min) {
      min = tx;
      normal.set(1, 0, 0);
    }
    if (ty <= min) {
      min = ty;
      normal.set(0, 1, 0);
    }
    if (tz <= min) {
      normal.set(0, 0, 1);
    }
    vec.crossVectors(tangents[0], normal).normalize();
    normals[0].crossVectors(tangents[0], vec);
    binormals[0].crossVectors(tangents[0], normals[0]);
    for (let i = 1; i <= segments; i++) {
      normals[i] = normals[i - 1].clone();
      binormals[i] = binormals[i - 1].clone();
      vec.crossVectors(tangents[i - 1], tangents[i]);
      if (vec.length() > Number.EPSILON) {
        vec.normalize();
        const theta = Math.acos(clamp3(tangents[i - 1].dot(tangents[i]), -1, 1));
        normals[i].applyMatrix4(mat.makeRotationAxis(vec, theta));
      }
      binormals[i].crossVectors(tangents[i], normals[i]);
    }
    if (closed === true) {
      let theta = Math.acos(clamp3(normals[0].dot(normals[segments]), -1, 1));
      theta /= segments;
      if (tangents[0].dot(vec.crossVectors(normals[0], normals[segments])) > 0) {
        theta = -theta;
      }
      for (let i = 1; i <= segments; i++) {
        normals[i].applyMatrix4(mat.makeRotationAxis(tangents[i], theta * i));
        binormals[i].crossVectors(tangents[i], normals[i]);
      }
    }
    return {
      tangents,
      normals,
      binormals
    };
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(source) {
    this.arcLengthDivisions = source.arcLengthDivisions;
    return this;
  }
  toJSON() {
    const data = {
      metadata: {
        version: 4.6,
        type: "Curve",
        generator: "Curve.toJSON"
      }
    };
    data.arcLengthDivisions = this.arcLengthDivisions;
    data.type = this.type;
    return data;
  }
  fromJSON(json) {
    this.arcLengthDivisions = json.arcLengthDivisions;
    return this;
  }
};
function CubicPoly() {
  let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
  function init(x02, x12, t0, t1) {
    c0 = x02;
    c1 = t0;
    c2 = -3 * x02 + 3 * x12 - 2 * t0 - t1;
    c3 = 2 * x02 - 2 * x12 + t0 + t1;
  }
  return {
    initCatmullRom: function(x02, x12, x2, x3, tension) {
      init(x12, x2, tension * (x2 - x02), tension * (x3 - x12));
    },
    initNonuniformCatmullRom: function(x02, x12, x2, x3, dt0, dt1, dt2) {
      let t1 = (x12 - x02) / dt0 - (x2 - x02) / (dt0 + dt1) + (x2 - x12) / dt1;
      let t2 = (x2 - x12) / dt1 - (x3 - x12) / (dt1 + dt2) + (x3 - x2) / dt2;
      t1 *= dt1;
      t2 *= dt1;
      init(x12, x2, t1, t2);
    },
    calc: function(t) {
      const t2 = t * t;
      const t3 = t2 * t;
      return c0 + c1 * t + c2 * t2 + c3 * t3;
    }
  };
}
var tmp = /* @__PURE__ */ new Vector3();
var px = /* @__PURE__ */ new CubicPoly();
var py = /* @__PURE__ */ new CubicPoly();
var pz = /* @__PURE__ */ new CubicPoly();
var CatmullRomCurve3 = class extends Curve {
  constructor(points = [], closed = false, curveType = "centripetal", tension = 0.5) {
    super();
    this.isCatmullRomCurve3 = true;
    this.type = "CatmullRomCurve3";
    this.points = points;
    this.closed = closed;
    this.curveType = curveType;
    this.tension = tension;
  }
  getPoint(t, optionalTarget = new Vector3()) {
    const point = optionalTarget;
    const points = this.points;
    const l = points.length;
    const p = (l - (this.closed ? 0 : 1)) * t;
    let intPoint = Math.floor(p);
    let weight = p - intPoint;
    if (this.closed) {
      intPoint += intPoint > 0 ? 0 : (Math.floor(Math.abs(intPoint) / l) + 1) * l;
    } else if (weight === 0 && intPoint === l - 1) {
      intPoint = l - 2;
      weight = 1;
    }
    let p0, p3;
    if (this.closed || intPoint > 0) {
      p0 = points[(intPoint - 1) % l];
    } else {
      tmp.subVectors(points[0], points[1]).add(points[0]);
      p0 = tmp;
    }
    const p1 = points[intPoint % l];
    const p2 = points[(intPoint + 1) % l];
    if (this.closed || intPoint + 2 < l) {
      p3 = points[(intPoint + 2) % l];
    } else {
      tmp.subVectors(points[l - 1], points[l - 2]).add(points[l - 1]);
      p3 = tmp;
    }
    if (this.curveType === "centripetal" || this.curveType === "chordal") {
      const pow = this.curveType === "chordal" ? 0.5 : 0.25;
      let dt0 = Math.pow(p0.distanceToSquared(p1), pow);
      let dt1 = Math.pow(p1.distanceToSquared(p2), pow);
      let dt2 = Math.pow(p2.distanceToSquared(p3), pow);
      if (dt1 < 1e-4) dt1 = 1;
      if (dt0 < 1e-4) dt0 = dt1;
      if (dt2 < 1e-4) dt2 = dt1;
      px.initNonuniformCatmullRom(p0.x, p1.x, p2.x, p3.x, dt0, dt1, dt2);
      py.initNonuniformCatmullRom(p0.y, p1.y, p2.y, p3.y, dt0, dt1, dt2);
      pz.initNonuniformCatmullRom(p0.z, p1.z, p2.z, p3.z, dt0, dt1, dt2);
    } else if (this.curveType === "catmullrom") {
      px.initCatmullRom(p0.x, p1.x, p2.x, p3.x, this.tension);
      py.initCatmullRom(p0.y, p1.y, p2.y, p3.y, this.tension);
      pz.initCatmullRom(p0.z, p1.z, p2.z, p3.z, this.tension);
    }
    point.set(
      px.calc(weight),
      py.calc(weight),
      pz.calc(weight)
    );
    return point;
  }
  copy(source) {
    super.copy(source);
    this.points = [];
    for (let i = 0, l = source.points.length; i < l; i++) {
      const point = source.points[i];
      this.points.push(point.clone());
    }
    this.closed = source.closed;
    this.curveType = source.curveType;
    this.tension = source.tension;
    return this;
  }
  toJSON() {
    const data = super.toJSON();
    data.points = [];
    for (let i = 0, l = this.points.length; i < l; i++) {
      const point = this.points[i];
      data.points.push(point.toArray());
    }
    data.closed = this.closed;
    data.curveType = this.curveType;
    data.tension = this.tension;
    return data;
  }
  fromJSON(json) {
    super.fromJSON(json);
    this.points = [];
    for (let i = 0, l = json.points.length; i < l; i++) {
      const point = json.points[i];
      this.points.push(new Vector3().fromArray(point));
    }
    this.closed = json.closed;
    this.curveType = json.curveType;
    this.tension = json.tension;
    return this;
  }
};
function convertArray(array, type, forceClone) {
  if (!array || // let 'undefined' and 'null' pass
  !forceClone && array.constructor === type) return array;
  if (typeof type.BYTES_PER_ELEMENT === "number") {
    return new type(array);
  }
  return Array.prototype.slice.call(array);
}
function isTypedArray(object) {
  return ArrayBuffer.isView(object) && !(object instanceof DataView);
}
var Interpolant = class {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    this.parameterPositions = parameterPositions;
    this._cachedIndex = 0;
    this.resultBuffer = resultBuffer !== void 0 ? resultBuffer : new sampleValues.constructor(sampleSize);
    this.sampleValues = sampleValues;
    this.valueSize = sampleSize;
    this.settings = null;
    this.DefaultSettings_ = {};
  }
  evaluate(t) {
    const pp = this.parameterPositions;
    let i1 = this._cachedIndex, t1 = pp[i1], t0 = pp[i1 - 1];
    validate_interval: {
      seek: {
        let right;
        linear_scan: {
          forward_scan: if (!(t < t1)) {
            for (let giveUpAt = i1 + 2; ; ) {
              if (t1 === void 0) {
                if (t < t0) break forward_scan;
                i1 = pp.length;
                this._cachedIndex = i1;
                return this.copySampleValue_(i1 - 1);
              }
              if (i1 === giveUpAt) break;
              t0 = t1;
              t1 = pp[++i1];
              if (t < t1) {
                break seek;
              }
            }
            right = pp.length;
            break linear_scan;
          }
          if (!(t >= t0)) {
            const t1global = pp[1];
            if (t < t1global) {
              i1 = 2;
              t0 = t1global;
            }
            for (let giveUpAt = i1 - 2; ; ) {
              if (t0 === void 0) {
                this._cachedIndex = 0;
                return this.copySampleValue_(0);
              }
              if (i1 === giveUpAt) break;
              t1 = t0;
              t0 = pp[--i1 - 1];
              if (t >= t0) {
                break seek;
              }
            }
            right = i1;
            i1 = 0;
            break linear_scan;
          }
          break validate_interval;
        }
        while (i1 < right) {
          const mid = i1 + right >>> 1;
          if (t < pp[mid]) {
            right = mid;
          } else {
            i1 = mid + 1;
          }
        }
        t1 = pp[i1];
        t0 = pp[i1 - 1];
        if (t0 === void 0) {
          this._cachedIndex = 0;
          return this.copySampleValue_(0);
        }
        if (t1 === void 0) {
          i1 = pp.length;
          this._cachedIndex = i1;
          return this.copySampleValue_(i1 - 1);
        }
      }
      this._cachedIndex = i1;
      this.intervalChanged_(i1, t0, t1);
    }
    return this.interpolate_(i1, t0, t, t1);
  }
  getSettings_() {
    return this.settings || this.DefaultSettings_;
  }
  copySampleValue_(index) {
    const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, offset = index * stride;
    for (let i = 0; i !== stride; ++i) {
      result[i] = values[offset + i];
    }
    return result;
  }
  // Template methods for derived classes:
  interpolate_() {
    throw new Error("call to abstract method");
  }
  intervalChanged_() {
  }
};
var CubicInterpolant = class extends Interpolant {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    super(parameterPositions, sampleValues, sampleSize, resultBuffer);
    this._weightPrev = -0;
    this._offsetPrev = -0;
    this._weightNext = -0;
    this._offsetNext = -0;
    this.DefaultSettings_ = {
      endingStart: ZeroCurvatureEnding,
      endingEnd: ZeroCurvatureEnding
    };
  }
  intervalChanged_(i1, t0, t1) {
    const pp = this.parameterPositions;
    let iPrev = i1 - 2, iNext = i1 + 1, tPrev = pp[iPrev], tNext = pp[iNext];
    if (tPrev === void 0) {
      switch (this.getSettings_().endingStart) {
        case ZeroSlopeEnding:
          iPrev = i1;
          tPrev = 2 * t0 - t1;
          break;
        case WrapAroundEnding:
          iPrev = pp.length - 2;
          tPrev = t0 + pp[iPrev] - pp[iPrev + 1];
          break;
        default:
          iPrev = i1;
          tPrev = t1;
      }
    }
    if (tNext === void 0) {
      switch (this.getSettings_().endingEnd) {
        case ZeroSlopeEnding:
          iNext = i1;
          tNext = 2 * t1 - t0;
          break;
        case WrapAroundEnding:
          iNext = 1;
          tNext = t1 + pp[1] - pp[0];
          break;
        default:
          iNext = i1 - 1;
          tNext = t0;
      }
    }
    const halfDt = (t1 - t0) * 0.5, stride = this.valueSize;
    this._weightPrev = halfDt / (t0 - tPrev);
    this._weightNext = halfDt / (tNext - t1);
    this._offsetPrev = iPrev * stride;
    this._offsetNext = iNext * stride;
  }
  interpolate_(i1, t0, t, t1) {
    const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, o1 = i1 * stride, o0 = o1 - stride, oP = this._offsetPrev, oN = this._offsetNext, wP = this._weightPrev, wN = this._weightNext, p = (t - t0) / (t1 - t0), pp = p * p, ppp = pp * p;
    const sP = -wP * ppp + 2 * wP * pp - wP * p;
    const s0 = (1 + wP) * ppp + (-1.5 - 2 * wP) * pp + (-0.5 + wP) * p + 1;
    const s1 = (-1 - wN) * ppp + (1.5 + wN) * pp + 0.5 * p;
    const sN = wN * ppp - wN * pp;
    for (let i = 0; i !== stride; ++i) {
      result[i] = sP * values[oP + i] + s0 * values[o0 + i] + s1 * values[o1 + i] + sN * values[oN + i];
    }
    return result;
  }
};
var LinearInterpolant = class extends Interpolant {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    super(parameterPositions, sampleValues, sampleSize, resultBuffer);
  }
  interpolate_(i1, t0, t, t1) {
    const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, offset1 = i1 * stride, offset0 = offset1 - stride, weight1 = (t - t0) / (t1 - t0), weight0 = 1 - weight1;
    for (let i = 0; i !== stride; ++i) {
      result[i] = values[offset0 + i] * weight0 + values[offset1 + i] * weight1;
    }
    return result;
  }
};
var DiscreteInterpolant = class extends Interpolant {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    super(parameterPositions, sampleValues, sampleSize, resultBuffer);
  }
  interpolate_(i1) {
    return this.copySampleValue_(i1 - 1);
  }
};
var KeyframeTrack = class {
  constructor(name, times, values, interpolation) {
    if (name === void 0) throw new Error("THREE.KeyframeTrack: track name is undefined");
    if (times === void 0 || times.length === 0) throw new Error("THREE.KeyframeTrack: no keyframes in track named " + name);
    this.name = name;
    this.times = convertArray(times, this.TimeBufferType);
    this.values = convertArray(values, this.ValueBufferType);
    this.setInterpolation(interpolation || this.DefaultInterpolation);
  }
  // Serialization (in static context, because of constructor invocation
  // and automatic invocation of .toJSON):
  static toJSON(track) {
    const trackType = track.constructor;
    let json;
    if (trackType.toJSON !== this.toJSON) {
      json = trackType.toJSON(track);
    } else {
      json = {
        "name": track.name,
        "times": convertArray(track.times, Array),
        "values": convertArray(track.values, Array)
      };
      const interpolation = track.getInterpolation();
      if (interpolation !== track.DefaultInterpolation) {
        json.interpolation = interpolation;
      }
    }
    json.type = track.ValueTypeName;
    return json;
  }
  InterpolantFactoryMethodDiscrete(result) {
    return new DiscreteInterpolant(this.times, this.values, this.getValueSize(), result);
  }
  InterpolantFactoryMethodLinear(result) {
    return new LinearInterpolant(this.times, this.values, this.getValueSize(), result);
  }
  InterpolantFactoryMethodSmooth(result) {
    return new CubicInterpolant(this.times, this.values, this.getValueSize(), result);
  }
  setInterpolation(interpolation) {
    let factoryMethod;
    switch (interpolation) {
      case InterpolateDiscrete:
        factoryMethod = this.InterpolantFactoryMethodDiscrete;
        break;
      case InterpolateLinear:
        factoryMethod = this.InterpolantFactoryMethodLinear;
        break;
      case InterpolateSmooth:
        factoryMethod = this.InterpolantFactoryMethodSmooth;
        break;
    }
    if (factoryMethod === void 0) {
      const message = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
      if (this.createInterpolant === void 0) {
        if (interpolation !== this.DefaultInterpolation) {
          this.setInterpolation(this.DefaultInterpolation);
        } else {
          throw new Error(message);
        }
      }
      console.warn("THREE.KeyframeTrack:", message);
      return this;
    }
    this.createInterpolant = factoryMethod;
    return this;
  }
  getInterpolation() {
    switch (this.createInterpolant) {
      case this.InterpolantFactoryMethodDiscrete:
        return InterpolateDiscrete;
      case this.InterpolantFactoryMethodLinear:
        return InterpolateLinear;
      case this.InterpolantFactoryMethodSmooth:
        return InterpolateSmooth;
    }
  }
  getValueSize() {
    return this.values.length / this.times.length;
  }
  // move all keyframes either forwards or backwards in time
  shift(timeOffset) {
    if (timeOffset !== 0) {
      const times = this.times;
      for (let i = 0, n = times.length; i !== n; ++i) {
        times[i] += timeOffset;
      }
    }
    return this;
  }
  // scale all keyframe times by a factor (useful for frame <-> seconds conversions)
  scale(timeScale) {
    if (timeScale !== 1) {
      const times = this.times;
      for (let i = 0, n = times.length; i !== n; ++i) {
        times[i] *= timeScale;
      }
    }
    return this;
  }
  // removes keyframes before and after animation without changing any values within the range [startTime, endTime].
  // IMPORTANT: We do not shift around keys to the start of the track time, because for interpolated keys this will change their values
  trim(startTime, endTime) {
    const times = this.times, nKeys = times.length;
    let from = 0, to = nKeys - 1;
    while (from !== nKeys && times[from] < startTime) {
      ++from;
    }
    while (to !== -1 && times[to] > endTime) {
      --to;
    }
    ++to;
    if (from !== 0 || to !== nKeys) {
      if (from >= to) {
        to = Math.max(to, 1);
        from = to - 1;
      }
      const stride = this.getValueSize();
      this.times = times.slice(from, to);
      this.values = this.values.slice(from * stride, to * stride);
    }
    return this;
  }
  // ensure we do not get a GarbageInGarbageOut situation, make sure tracks are at least minimally viable
  validate() {
    let valid = true;
    const valueSize = this.getValueSize();
    if (valueSize - Math.floor(valueSize) !== 0) {
      console.error("THREE.KeyframeTrack: Invalid value size in track.", this);
      valid = false;
    }
    const times = this.times, values = this.values, nKeys = times.length;
    if (nKeys === 0) {
      console.error("THREE.KeyframeTrack: Track is empty.", this);
      valid = false;
    }
    let prevTime = null;
    for (let i = 0; i !== nKeys; i++) {
      const currTime = times[i];
      if (typeof currTime === "number" && isNaN(currTime)) {
        console.error("THREE.KeyframeTrack: Time is not a valid number.", this, i, currTime);
        valid = false;
        break;
      }
      if (prevTime !== null && prevTime > currTime) {
        console.error("THREE.KeyframeTrack: Out of order keys.", this, i, currTime, prevTime);
        valid = false;
        break;
      }
      prevTime = currTime;
    }
    if (values !== void 0) {
      if (isTypedArray(values)) {
        for (let i = 0, n = values.length; i !== n; ++i) {
          const value = values[i];
          if (isNaN(value)) {
            console.error("THREE.KeyframeTrack: Value is not a valid number.", this, i, value);
            valid = false;
            break;
          }
        }
      }
    }
    return valid;
  }
  // removes equivalent sequential keys as common in morph target sequences
  // (0,0,0,0,1,1,1,0,0,0,0,0,0,0) --> (0,0,1,1,0,0)
  optimize() {
    const times = this.times.slice(), values = this.values.slice(), stride = this.getValueSize(), smoothInterpolation = this.getInterpolation() === InterpolateSmooth, lastIndex = times.length - 1;
    let writeIndex = 1;
    for (let i = 1; i < lastIndex; ++i) {
      let keep = false;
      const time = times[i];
      const timeNext = times[i + 1];
      if (time !== timeNext && (i !== 1 || time !== times[0])) {
        if (!smoothInterpolation) {
          const offset = i * stride, offsetP = offset - stride, offsetN = offset + stride;
          for (let j = 0; j !== stride; ++j) {
            const value = values[offset + j];
            if (value !== values[offsetP + j] || value !== values[offsetN + j]) {
              keep = true;
              break;
            }
          }
        } else {
          keep = true;
        }
      }
      if (keep) {
        if (i !== writeIndex) {
          times[writeIndex] = times[i];
          const readOffset = i * stride, writeOffset = writeIndex * stride;
          for (let j = 0; j !== stride; ++j) {
            values[writeOffset + j] = values[readOffset + j];
          }
        }
        ++writeIndex;
      }
    }
    if (lastIndex > 0) {
      times[writeIndex] = times[lastIndex];
      for (let readOffset = lastIndex * stride, writeOffset = writeIndex * stride, j = 0; j !== stride; ++j) {
        values[writeOffset + j] = values[readOffset + j];
      }
      ++writeIndex;
    }
    if (writeIndex !== times.length) {
      this.times = times.slice(0, writeIndex);
      this.values = values.slice(0, writeIndex * stride);
    } else {
      this.times = times;
      this.values = values;
    }
    return this;
  }
  clone() {
    const times = this.times.slice();
    const values = this.values.slice();
    const TypedKeyframeTrack = this.constructor;
    const track = new TypedKeyframeTrack(this.name, times, values);
    track.createInterpolant = this.createInterpolant;
    return track;
  }
};
KeyframeTrack.prototype.TimeBufferType = Float32Array;
KeyframeTrack.prototype.ValueBufferType = Float32Array;
KeyframeTrack.prototype.DefaultInterpolation = InterpolateLinear;
var BooleanKeyframeTrack = class extends KeyframeTrack {
  // No interpolation parameter because only InterpolateDiscrete is valid.
  constructor(name, times, values) {
    super(name, times, values);
  }
};
BooleanKeyframeTrack.prototype.ValueTypeName = "bool";
BooleanKeyframeTrack.prototype.ValueBufferType = Array;
BooleanKeyframeTrack.prototype.DefaultInterpolation = InterpolateDiscrete;
BooleanKeyframeTrack.prototype.InterpolantFactoryMethodLinear = void 0;
BooleanKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
var ColorKeyframeTrack = class extends KeyframeTrack {
};
ColorKeyframeTrack.prototype.ValueTypeName = "color";
var NumberKeyframeTrack = class extends KeyframeTrack {
};
NumberKeyframeTrack.prototype.ValueTypeName = "number";
var QuaternionLinearInterpolant = class extends Interpolant {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    super(parameterPositions, sampleValues, sampleSize, resultBuffer);
  }
  interpolate_(i1, t0, t, t1) {
    const result = this.resultBuffer, values = this.sampleValues, stride = this.valueSize, alpha = (t - t0) / (t1 - t0);
    let offset = i1 * stride;
    for (let end = offset + stride; offset !== end; offset += 4) {
      Quaternion.slerpFlat(result, 0, values, offset - stride, values, offset, alpha);
    }
    return result;
  }
};
var QuaternionKeyframeTrack = class extends KeyframeTrack {
  InterpolantFactoryMethodLinear(result) {
    return new QuaternionLinearInterpolant(this.times, this.values, this.getValueSize(), result);
  }
};
QuaternionKeyframeTrack.prototype.ValueTypeName = "quaternion";
QuaternionKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
var StringKeyframeTrack = class extends KeyframeTrack {
  // No interpolation parameter because only InterpolateDiscrete is valid.
  constructor(name, times, values) {
    super(name, times, values);
  }
};
StringKeyframeTrack.prototype.ValueTypeName = "string";
StringKeyframeTrack.prototype.ValueBufferType = Array;
StringKeyframeTrack.prototype.DefaultInterpolation = InterpolateDiscrete;
StringKeyframeTrack.prototype.InterpolantFactoryMethodLinear = void 0;
StringKeyframeTrack.prototype.InterpolantFactoryMethodSmooth = void 0;
var VectorKeyframeTrack = class extends KeyframeTrack {
};
VectorKeyframeTrack.prototype.ValueTypeName = "vector";
var LoadingManager = class {
  constructor(onLoad, onProgress, onError) {
    const scope = this;
    let isLoading = false;
    let itemsLoaded = 0;
    let itemsTotal = 0;
    let urlModifier = void 0;
    const handlers = [];
    this.onStart = void 0;
    this.onLoad = onLoad;
    this.onProgress = onProgress;
    this.onError = onError;
    this.itemStart = function(url) {
      itemsTotal++;
      if (isLoading === false) {
        if (scope.onStart !== void 0) {
          scope.onStart(url, itemsLoaded, itemsTotal);
        }
      }
      isLoading = true;
    };
    this.itemEnd = function(url) {
      itemsLoaded++;
      if (scope.onProgress !== void 0) {
        scope.onProgress(url, itemsLoaded, itemsTotal);
      }
      if (itemsLoaded === itemsTotal) {
        isLoading = false;
        if (scope.onLoad !== void 0) {
          scope.onLoad();
        }
      }
    };
    this.itemError = function(url) {
      if (scope.onError !== void 0) {
        scope.onError(url);
      }
    };
    this.resolveURL = function(url) {
      if (urlModifier) {
        return urlModifier(url);
      }
      return url;
    };
    this.setURLModifier = function(transform) {
      urlModifier = transform;
      return this;
    };
    this.addHandler = function(regex, loader) {
      handlers.push(regex, loader);
      return this;
    };
    this.removeHandler = function(regex) {
      const index = handlers.indexOf(regex);
      if (index !== -1) {
        handlers.splice(index, 2);
      }
      return this;
    };
    this.getHandler = function(file2) {
      for (let i = 0, l = handlers.length; i < l; i += 2) {
        const regex = handlers[i];
        const loader = handlers[i + 1];
        if (regex.global) regex.lastIndex = 0;
        if (regex.test(file2)) {
          return loader;
        }
      }
      return null;
    };
  }
};
var DefaultLoadingManager = /* @__PURE__ */ new LoadingManager();
var Loader = class {
  constructor(manager) {
    this.manager = manager !== void 0 ? manager : DefaultLoadingManager;
    this.crossOrigin = "anonymous";
    this.withCredentials = false;
    this.path = "";
    this.resourcePath = "";
    this.requestHeader = {};
  }
  load() {
  }
  loadAsync(url, onProgress) {
    const scope = this;
    return new Promise(function(resolve, reject) {
      scope.load(url, resolve, onProgress, reject);
    });
  }
  parse() {
  }
  setCrossOrigin(crossOrigin) {
    this.crossOrigin = crossOrigin;
    return this;
  }
  setWithCredentials(value) {
    this.withCredentials = value;
    return this;
  }
  setPath(path4) {
    this.path = path4;
    return this;
  }
  setResourcePath(resourcePath) {
    this.resourcePath = resourcePath;
    return this;
  }
  setRequestHeader(requestHeader) {
    this.requestHeader = requestHeader;
    return this;
  }
};
Loader.DEFAULT_MATERIAL_NAME = "__DEFAULT";
var _RESERVED_CHARS_RE = "\\[\\]\\.:\\/";
var _reservedRe = new RegExp("[" + _RESERVED_CHARS_RE + "]", "g");
var _wordChar = "[^" + _RESERVED_CHARS_RE + "]";
var _wordCharOrDot = "[^" + _RESERVED_CHARS_RE.replace("\\.", "") + "]";
var _directoryRe = /* @__PURE__ */ /((?:WC+[\/:])*)/.source.replace("WC", _wordChar);
var _nodeRe = /* @__PURE__ */ /(WCOD+)?/.source.replace("WCOD", _wordCharOrDot);
var _objectRe = /* @__PURE__ */ /(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC", _wordChar);
var _propertyRe = /* @__PURE__ */ /\.(WC+)(?:\[(.+)\])?/.source.replace("WC", _wordChar);
var _trackRe = new RegExp(
  "^" + _directoryRe + _nodeRe + _objectRe + _propertyRe + "$"
);
var _supportedObjectNames = ["material", "materials", "bones", "map"];
var Composite = class {
  constructor(targetGroup, path4, optionalParsedPath) {
    const parsedPath = optionalParsedPath || PropertyBinding.parseTrackName(path4);
    this._targetGroup = targetGroup;
    this._bindings = targetGroup.subscribe_(path4, parsedPath);
  }
  getValue(array, offset) {
    this.bind();
    const firstValidIndex = this._targetGroup.nCachedObjects_, binding = this._bindings[firstValidIndex];
    if (binding !== void 0) binding.getValue(array, offset);
  }
  setValue(array, offset) {
    const bindings = this._bindings;
    for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) {
      bindings[i].setValue(array, offset);
    }
  }
  bind() {
    const bindings = this._bindings;
    for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) {
      bindings[i].bind();
    }
  }
  unbind() {
    const bindings = this._bindings;
    for (let i = this._targetGroup.nCachedObjects_, n = bindings.length; i !== n; ++i) {
      bindings[i].unbind();
    }
  }
};
var PropertyBinding = class _PropertyBinding {
  constructor(rootNode, path4, parsedPath) {
    this.path = path4;
    this.parsedPath = parsedPath || _PropertyBinding.parseTrackName(path4);
    this.node = _PropertyBinding.findNode(rootNode, this.parsedPath.nodeName);
    this.rootNode = rootNode;
    this.getValue = this._getValue_unbound;
    this.setValue = this._setValue_unbound;
  }
  static create(root, path4, parsedPath) {
    if (!(root && root.isAnimationObjectGroup)) {
      return new _PropertyBinding(root, path4, parsedPath);
    } else {
      return new _PropertyBinding.Composite(root, path4, parsedPath);
    }
  }
  /**
   * Replaces spaces with underscores and removes unsupported characters from
   * node names, to ensure compatibility with parseTrackName().
   *
   * @param {string} name Node name to be sanitized.
   * @return {string}
   */
  static sanitizeNodeName(name) {
    return name.replace(/\s/g, "_").replace(_reservedRe, "");
  }
  static parseTrackName(trackName) {
    const matches = _trackRe.exec(trackName);
    if (matches === null) {
      throw new Error("PropertyBinding: Cannot parse trackName: " + trackName);
    }
    const results = {
      // directoryName: matches[ 1 ], // (tschw) currently unused
      nodeName: matches[2],
      objectName: matches[3],
      objectIndex: matches[4],
      propertyName: matches[5],
      // required
      propertyIndex: matches[6]
    };
    const lastDot = results.nodeName && results.nodeName.lastIndexOf(".");
    if (lastDot !== void 0 && lastDot !== -1) {
      const objectName = results.nodeName.substring(lastDot + 1);
      if (_supportedObjectNames.indexOf(objectName) !== -1) {
        results.nodeName = results.nodeName.substring(0, lastDot);
        results.objectName = objectName;
      }
    }
    if (results.propertyName === null || results.propertyName.length === 0) {
      throw new Error("PropertyBinding: can not parse propertyName from trackName: " + trackName);
    }
    return results;
  }
  static findNode(root, nodeName) {
    if (nodeName === void 0 || nodeName === "" || nodeName === "." || nodeName === -1 || nodeName === root.name || nodeName === root.uuid) {
      return root;
    }
    if (root.skeleton) {
      const bone = root.skeleton.getBoneByName(nodeName);
      if (bone !== void 0) {
        return bone;
      }
    }
    if (root.children) {
      const searchNodeSubtree = function(children) {
        for (let i = 0; i < children.length; i++) {
          const childNode = children[i];
          if (childNode.name === nodeName || childNode.uuid === nodeName) {
            return childNode;
          }
          const result = searchNodeSubtree(childNode.children);
          if (result) return result;
        }
        return null;
      };
      const subTreeNode = searchNodeSubtree(root.children);
      if (subTreeNode) {
        return subTreeNode;
      }
    }
    return null;
  }
  // these are used to "bind" a nonexistent property
  _getValue_unavailable() {
  }
  _setValue_unavailable() {
  }
  // Getters
  _getValue_direct(buffer, offset) {
    buffer[offset] = this.targetObject[this.propertyName];
  }
  _getValue_array(buffer, offset) {
    const source = this.resolvedProperty;
    for (let i = 0, n = source.length; i !== n; ++i) {
      buffer[offset++] = source[i];
    }
  }
  _getValue_arrayElement(buffer, offset) {
    buffer[offset] = this.resolvedProperty[this.propertyIndex];
  }
  _getValue_toArray(buffer, offset) {
    this.resolvedProperty.toArray(buffer, offset);
  }
  // Direct
  _setValue_direct(buffer, offset) {
    this.targetObject[this.propertyName] = buffer[offset];
  }
  _setValue_direct_setNeedsUpdate(buffer, offset) {
    this.targetObject[this.propertyName] = buffer[offset];
    this.targetObject.needsUpdate = true;
  }
  _setValue_direct_setMatrixWorldNeedsUpdate(buffer, offset) {
    this.targetObject[this.propertyName] = buffer[offset];
    this.targetObject.matrixWorldNeedsUpdate = true;
  }
  // EntireArray
  _setValue_array(buffer, offset) {
    const dest = this.resolvedProperty;
    for (let i = 0, n = dest.length; i !== n; ++i) {
      dest[i] = buffer[offset++];
    }
  }
  _setValue_array_setNeedsUpdate(buffer, offset) {
    const dest = this.resolvedProperty;
    for (let i = 0, n = dest.length; i !== n; ++i) {
      dest[i] = buffer[offset++];
    }
    this.targetObject.needsUpdate = true;
  }
  _setValue_array_setMatrixWorldNeedsUpdate(buffer, offset) {
    const dest = this.resolvedProperty;
    for (let i = 0, n = dest.length; i !== n; ++i) {
      dest[i] = buffer[offset++];
    }
    this.targetObject.matrixWorldNeedsUpdate = true;
  }
  // ArrayElement
  _setValue_arrayElement(buffer, offset) {
    this.resolvedProperty[this.propertyIndex] = buffer[offset];
  }
  _setValue_arrayElement_setNeedsUpdate(buffer, offset) {
    this.resolvedProperty[this.propertyIndex] = buffer[offset];
    this.targetObject.needsUpdate = true;
  }
  _setValue_arrayElement_setMatrixWorldNeedsUpdate(buffer, offset) {
    this.resolvedProperty[this.propertyIndex] = buffer[offset];
    this.targetObject.matrixWorldNeedsUpdate = true;
  }
  // HasToFromArray
  _setValue_fromArray(buffer, offset) {
    this.resolvedProperty.fromArray(buffer, offset);
  }
  _setValue_fromArray_setNeedsUpdate(buffer, offset) {
    this.resolvedProperty.fromArray(buffer, offset);
    this.targetObject.needsUpdate = true;
  }
  _setValue_fromArray_setMatrixWorldNeedsUpdate(buffer, offset) {
    this.resolvedProperty.fromArray(buffer, offset);
    this.targetObject.matrixWorldNeedsUpdate = true;
  }
  _getValue_unbound(targetArray, offset) {
    this.bind();
    this.getValue(targetArray, offset);
  }
  _setValue_unbound(sourceArray, offset) {
    this.bind();
    this.setValue(sourceArray, offset);
  }
  // create getter / setter pair for a property in the scene graph
  bind() {
    let targetObject = this.node;
    const parsedPath = this.parsedPath;
    const objectName = parsedPath.objectName;
    const propertyName = parsedPath.propertyName;
    let propertyIndex = parsedPath.propertyIndex;
    if (!targetObject) {
      targetObject = _PropertyBinding.findNode(this.rootNode, parsedPath.nodeName);
      this.node = targetObject;
    }
    this.getValue = this._getValue_unavailable;
    this.setValue = this._setValue_unavailable;
    if (!targetObject) {
      console.warn("THREE.PropertyBinding: No target node found for track: " + this.path + ".");
      return;
    }
    if (objectName) {
      let objectIndex = parsedPath.objectIndex;
      switch (objectName) {
        case "materials":
          if (!targetObject.material) {
            console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.", this);
            return;
          }
          if (!targetObject.material.materials) {
            console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
            return;
          }
          targetObject = targetObject.material.materials;
          break;
        case "bones":
          if (!targetObject.skeleton) {
            console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
            return;
          }
          targetObject = targetObject.skeleton.bones;
          for (let i = 0; i < targetObject.length; i++) {
            if (targetObject[i].name === objectIndex) {
              objectIndex = i;
              break;
            }
          }
          break;
        case "map":
          if ("map" in targetObject) {
            targetObject = targetObject.map;
            break;
          }
          if (!targetObject.material) {
            console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.", this);
            return;
          }
          if (!targetObject.material.map) {
            console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
            return;
          }
          targetObject = targetObject.material.map;
          break;
        default:
          if (targetObject[objectName] === void 0) {
            console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.", this);
            return;
          }
          targetObject = targetObject[objectName];
      }
      if (objectIndex !== void 0) {
        if (targetObject[objectIndex] === void 0) {
          console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, targetObject);
          return;
        }
        targetObject = targetObject[objectIndex];
      }
    }
    const nodeProperty = targetObject[propertyName];
    if (nodeProperty === void 0) {
      const nodeName = parsedPath.nodeName;
      console.error("THREE.PropertyBinding: Trying to update property for track: " + nodeName + "." + propertyName + " but it wasn't found.", targetObject);
      return;
    }
    let versioning = this.Versioning.None;
    this.targetObject = targetObject;
    if (targetObject.needsUpdate !== void 0) {
      versioning = this.Versioning.NeedsUpdate;
    } else if (targetObject.matrixWorldNeedsUpdate !== void 0) {
      versioning = this.Versioning.MatrixWorldNeedsUpdate;
    }
    let bindingType = this.BindingType.Direct;
    if (propertyIndex !== void 0) {
      if (propertyName === "morphTargetInfluences") {
        if (!targetObject.geometry) {
          console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
          return;
        }
        if (!targetObject.geometry.morphAttributes) {
          console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
          return;
        }
        if (targetObject.morphTargetDictionary[propertyIndex] !== void 0) {
          propertyIndex = targetObject.morphTargetDictionary[propertyIndex];
        }
      }
      bindingType = this.BindingType.ArrayElement;
      this.resolvedProperty = nodeProperty;
      this.propertyIndex = propertyIndex;
    } else if (nodeProperty.fromArray !== void 0 && nodeProperty.toArray !== void 0) {
      bindingType = this.BindingType.HasFromToArray;
      this.resolvedProperty = nodeProperty;
    } else if (Array.isArray(nodeProperty)) {
      bindingType = this.BindingType.EntireArray;
      this.resolvedProperty = nodeProperty;
    } else {
      this.propertyName = propertyName;
    }
    this.getValue = this.GetterByBindingType[bindingType];
    this.setValue = this.SetterByBindingTypeAndVersioning[bindingType][versioning];
  }
  unbind() {
    this.node = null;
    this.getValue = this._getValue_unbound;
    this.setValue = this._setValue_unbound;
  }
};
PropertyBinding.Composite = Composite;
PropertyBinding.prototype.BindingType = {
  Direct: 0,
  EntireArray: 1,
  ArrayElement: 2,
  HasFromToArray: 3
};
PropertyBinding.prototype.Versioning = {
  None: 0,
  NeedsUpdate: 1,
  MatrixWorldNeedsUpdate: 2
};
PropertyBinding.prototype.GetterByBindingType = [
  PropertyBinding.prototype._getValue_direct,
  PropertyBinding.prototype._getValue_array,
  PropertyBinding.prototype._getValue_arrayElement,
  PropertyBinding.prototype._getValue_toArray
];
PropertyBinding.prototype.SetterByBindingTypeAndVersioning = [
  [
    // Direct
    PropertyBinding.prototype._setValue_direct,
    PropertyBinding.prototype._setValue_direct_setNeedsUpdate,
    PropertyBinding.prototype._setValue_direct_setMatrixWorldNeedsUpdate
  ],
  [
    // EntireArray
    PropertyBinding.prototype._setValue_array,
    PropertyBinding.prototype._setValue_array_setNeedsUpdate,
    PropertyBinding.prototype._setValue_array_setMatrixWorldNeedsUpdate
  ],
  [
    // ArrayElement
    PropertyBinding.prototype._setValue_arrayElement,
    PropertyBinding.prototype._setValue_arrayElement_setNeedsUpdate,
    PropertyBinding.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate
  ],
  [
    // HasToFromArray
    PropertyBinding.prototype._setValue_fromArray,
    PropertyBinding.prototype._setValue_fromArray_setNeedsUpdate,
    PropertyBinding.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate
  ]
];
var _controlInterpolantsResultBuffer = new Float32Array(1);
if (typeof __THREE_DEVTOOLS__ !== "undefined") {
  __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: {
    revision: REVISION
  } }));
}
if (typeof window !== "undefined") {
  if (window.__THREE__) {
    console.warn("WARNING: Multiple instances of Three.js being imported.");
  } else {
    window.__THREE__ = REVISION;
  }
}

// src/infra.js
var RIVER = { x0: 106, x1: 134, z0: 905, z1: 1705, w0: 99, w1: 141, y: -6.6, walk: -5.75 };
var PIER = { x0: 676, x1: 1064, z: 1340 };

// src/landings.js
var LANDINGS = [{ z: 1190, side: -1, name: "RIVER TOURS" }, { z: 1490, side: -1, name: "OLD TOWN LANDING" }, { z: 1590, side: 1, name: "NORTH AVE LANDING" }, { z: 1290, side: 1, name: "MONROE LANDING" }, { z: 990, side: 1, name: "GRAND LANDING" }];

// src/net/boatsim.js
var clamp4 = (v, a, b) => Math.max(a, Math.min(b, v));
var lerp4 = (a, b, t) => a + (b - a) * t;
var V = (x = 0, y = 0, z2 = 0) => new Vector3(x, y, z2);
var ss2 = (a, b, x) => {
  const t = clamp4((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var rand = (a, b) => a + Math.random() * (b - a);
var TYPES = { fishing: { L: 5.6, B: 2, H: 0.62, D: 0.34, bow: 0.48, v: 5.2, seats: [[-1.6, 0.55, -0.35, "sitfish"], [0.55, 0.55, 0.3, "sitfish"]] }, runabout: { L: 6.6, B: 2.35, H: 0.78, D: 0.42, bow: 0.55, v: 9.5, seats: [[-0.3, 0.62, 0.45, "sit"], [-0.3, 0.62, -0.45, "sit"]] }, cruiser: { L: 9.4, B: 3.1, H: 1.15, D: 0.62, bow: 0.5, v: 6.6, seats: [[-3.1, 0.86, 0.5, "sitfish"], [-3.1, 0.86, -0.6, "sit"]] }, utility: { L: 8.4, B: 3, H: 0.95, D: 0.62, bow: 0.36, v: 4.6, seats: [[-2.7, 0.72, 0.8, "sitfish"]] } };
var ROUTES = [
  { type: "fishing", c: 0, p: [[770, 1238], [860, 1208], [975, 1212], [1075, 1150], [1062, 1040], [950, 970], [815, 985], [752, 1062], [778, 1150]], fish: [0.22, 0.52, 0.74] },
  { type: "cruiser", c: 0, p: [[1010, 1105], [1165, 1010], [1255, 830], [1190, 640], [1010, 560], [845, 640], [790, 800], [865, 965]], fish: [0.34, 0.8] },
  { type: "runabout", c: 1, p: [[800, 1450], [905, 1428], [1040, 1436], [1135, 1500], [1085, 1600], [975, 1650], [905, 1570], [805, 1530], [745, 1490]], fish: [0.6] },
  { type: "utility", c: 0, p: [[1185, 1190], [1240, 1400], [1190, 1605], [1040, 1770], [890, 1748], [930, 1690], [1030, 1650], [1140, 1500], [1105, 1370], [1125, 1255]], fish: [0.45] },
  { type: "fishing", c: 2, p: [[765, 1700], [860, 1712], [955, 1795], [905, 1905], [790, 1915], [722, 1835], [716, 1755]], fish: [0.15, 0.5, 0.82] },
  { type: "runabout", c: 2, p: [[1090, 1290], [1300, 1180], [1440, 950], [1330, 700], [1120, 620], [985, 760], [1080, 960], [1180, 1120]], fish: [0.4] },
  { type: "cruiser", c: 1, p: [[1120, 1440], [1330, 1500], [1420, 1720], [1230, 1880], [1010, 1870], [980, 1760], [1120, 1690], [1200, 1580]], fish: [0.3, 0.7] }
];
var curveOf = (r) => {
  const c = new CatmullRomCurve3(r.p.map((p) => V(p[0], 0, p[1])), true, "centripetal");
  c.arcLengthDivisions = 400;
  return c;
};
function stepBoats(self2, dt) {
  if ((self2.away || 0) > 420 * (self2.reach || 1)) {
    self2.idle = (self2.idle || 0) + dt;
    if (self2.idle < 0.15) return;
    dt = self2.idle;
  }
  self2.idle = 0;
  const p = V(), q = V();
  self2.boats.forEach((b, i) => {
    b.on = i < Math.ceil(self2.boats.length * self2.count);
    b.g.visible = b.on;
    if (!b.on) return;
    const u = (s) => (s % b.len + b.len) % b.len / b.len;
    b.curve.getPointAt(u(b.s), p);
    b.curve.getPointAt(u(b.s + 3), q);
    const yaw = Math.atan2(-(q.z - p.z), q.x - p.x);
    b.curve.getPointAt(u(b.s + 26), q);
    const y2 = Math.atan2(-(q.z - p.z), q.x - p.x);
    let turn = y2 - yaw;
    turn -= Math.round(turn / 6.28318) * 6.28318;
    let v = b.T.v * (1 - 0.35 * Math.min(1, Math.abs(turn) * 1.1));
    const dock = Math.max(0, Math.max(PIER.x0 - 20 - p.x, p.x - PIER.x1 - 10, Math.abs(p.z - PIER.z) - 95));
    if (dock < 30) v = Math.min(v, lerp4(2.6, b.T.v, dock / 30));
    v *= 1 - 0.35 * self2.env.S.storm;
    let give = 0;
    for (const o of self2.boats) if (o !== b && o.on) {
      const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
      if (d < 46 && dx * Math.cos(yaw) - dz * Math.sin(yaw) > 0) {
        v = Math.min(v, o.i < b.i ? d < 20 ? 0.4 : 2.2 : 4);
        give = 5;
      }
    }
    b.off += clamp4(give - b.off, -1.1 * dt, 1.1 * dt);
    if (b.wait > 0) {
      b.wait -= dt;
      v = 0;
      if (b.wait <= 0) {
        b.fi = (b.fi + 1) % b.r.fish.length;
        if (Math.random() < 0.35) b.fi = (b.fi + 1) % b.r.fish.length;
        b.next = b.r.fish[b.fi] * b.len;
      }
    } else {
      let g = b.next - b.s % b.len;
      if (g < -2) g += b.len;
      if (g < 60) v = Math.min(v, Math.sqrt(2 * 0.32 * Math.max(0, g)) + 0.15);
      if (g < 0.8 && b.v < 0.5) b.wait = rand(35, 110);
    }
    b.v += clamp4(v - b.v, -0.7 * dt, 0.55 * dt);
    b.s += b.v * dt;
    b.yaw = yaw;
    b.turn = turn;
    b.x = p.x + Math.sin(yaw) * b.off;
    b.z = p.z + Math.cos(yaw) * b.off;
  });
}
var KIND = { deck: { L: 19.4, B: 5.2, H: 1.25, D: 0.72, bow: 0.34, v: 2.9, top: 2.62 }, glass: { L: 17.6, B: 4.7, H: 1.05, D: 0.62, bow: 0.3, v: 2.5, top: 2.5 }, taxi: { L: 11.6, B: 3.7, H: 1, D: 0.55, bow: 0.36, v: 4.5, top: 2.4 } };
var S = 113.1;
var NL = 126.9;
var EB = 1781.4;
var WB = 1768.6;
var path2 = (lake) => {
  const P = [], line = (x02, z0, x12, z1) => {
    const n2 = Math.ceil(Math.hypot(x12 - x02, z1 - z0) / 2);
    for (let i = 0; i < n2; i++) P.push([lerp4(x02, x12, i / n2), lerp4(z0, z1, i / n2)]);
  }, arc = (cx, cz, r, a0, a1) => {
    const n2 = Math.ceil(Math.abs(a1 - a0) * r / 1.2);
    for (let i = 0; i < n2; i++) {
      const a = lerp4(a0, a1, i / n2);
      P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }, pi = Math.PI;
  line(S, 926, S, lake ? 1767.4 : 1768);
  if (lake) {
    arc(127.1, 1767.4, 14, pi, pi / 2);
    line(127.1, EB, 588, EB);
    arc(588, 1775, 6.4, pi / 2, -pi / 2);
    line(588, WB, 136, WB);
    arc(136, 1759.5, 9.1, pi / 2, pi);
    line(NL, 1759.5, NL, 926);
  } else {
    arc(120, 1768, 6.9, pi, 0);
    line(NL, 1768, NL, 926);
  }
  arc(120, 926, 6.9, 0, -pi);
  const n = P.length, D = [0];
  for (let i = 1; i <= n; i++) {
    const a = P[i - 1], b = P[i % n];
    D.push(D[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { P, D, len: D[n] };
};
var FLEET = [
  { kind: "deck", lake: 0, s: 0.115, name: "CITY OF BRICKS", c: [0.04, 0.11, 0.3], c2: [0.03, 0.07, 0.18], stops: [0, 3], wait: [26, 44] },
  { kind: "taxi", lake: 0, s: 0.4, name: "RIVER TAXI", c: [0.78, 0.5, 0.02], c2: [0.04, 0.05, 0.06], stops: [0, 1, 2, 3, 4], wait: [8, 15] },
  { kind: "glass", lake: 1, s: 0.24, name: "SKYLINE QUEEN", c: [0.3, 0.03, 0.04], c2: [0.24, 0.03, 0.04], stops: [1, 4], wait: [22, 38] },
  { kind: "deck", lake: 1, s: 0.72, name: "LADY LAKEVIEW", c: [0.03, 0.22, 0.16], c2: [0.02, 0.13, 0.1], stops: [2, 3], wait: [26, 40] },
  { kind: "taxi", lake: 0, s: 0.86, name: "RIVER TAXI", c: [0.78, 0.5, 0.02], c2: [0.04, 0.05, 0.06], stops: [4, 0, 2], wait: [8, 15] }
];
var ZONES = [[90, 900, 150, 948], [90, 1738, 158, 1800], [566, 1750, 625, 1800]];
var zones = () => ZONES.map(() => null);
function landingStops(r, R) {
  return r.stops.map((k) => {
    const q = LANDINGS[k], x = q.side < 0 ? S : NL;
    let b = 0, d = 1e9;
    R.P.forEach((p, j) => {
      const e = Math.hypot(p[0] - x, p[1] - q.z);
      if (e < d) {
        d = e;
        b = j;
      }
    });
    return { s: R.D[b], k, side: q.side };
  }).sort((a, b) => a.s - b.s);
}
function pt(R, s, o) {
  s = (s % R.len + R.len) % R.len;
  let a = 0, b = R.D.length - 2;
  while (a < b) {
    const m = a + b + 1 >> 1;
    if (R.D[m] <= s) a = m;
    else b = m - 1;
  }
  const p = R.P[a], q = R.P[(a + 1) % R.P.length], t = (s - R.D[a]) / (R.D[a + 1] - R.D[a]);
  o[0] = lerp4(p[0], q[0], t);
  o[1] = lerp4(p[1], q[1], t);
  return o;
}
function at(b) {
  const p = pt(b.R, b.s, [0, 0]), q = pt(b.R, b.s + b.T.L * 0.28, [0, 0]), r = pt(b.R, b.s - b.T.L * 0.28, [0, 0]);
  let yaw = Math.atan2(-(q[1] - r[1]), q[0] - r[0]), d = yaw - b.yaw;
  d -= Math.round(d / 6.28318) * 6.28318;
  b.turn = d;
  b.yaw = yaw;
  b.x = p[0] + Math.sin(yaw) * b.off;
  b.z = p[1] + Math.cos(yaw) * b.off;
}
function stepTours(self2, dt, swimmers) {
  for (const b of self2.boats) {
    if (!b.on) continue;
    b.t += dt;
    const L = b.R.len, s = (b.s % L + L) % L;
    let v = b.T.v;
    const st = b.stops[b.next];
    let g = st.s - s;
    if (g < -4) g += L;
    const c = Math.cos(b.yaw), n = Math.sin(b.yaw);
    let off = 0;
    if (b.wait > 0) {
      b.wait -= dt;
      v = 0;
      off = 1.12;
      if (b.wait <= 0) {
        b.next = (b.next + 1) % b.stops.length;
        b.gone = 6;
      }
    } else {
      if (g < 70) v = Math.min(v, Math.sqrt(2 * 0.1 * Math.max(0, g)) + 0.1);
      if (g < 46) off = 1.12 * ss2(46, 16, g);
      if (g < 0.5) {
        b.wait = rand(...b.r.wait);
        b.v = 0;
      }
      if (b.gone > 0) {
        b.gone -= dt;
        v = Math.min(v, 0.8);
      }
    }
    b.off += clamp4(off - b.off, -0.16 * dt, 0.16 * dt);
    for (const o of self2.boats) if (o !== b && o.on) {
      const dx = o.x - b.x, dz = o.z - b.z, u = dx * c - dz * n, w = Math.abs(dx * n + dz * c), gap = u - (b.T.L + o.T.L) / 2;
      if (u > 0 && w < 4.4 && gap < 34 && Math.cos(o.yaw - b.yaw) > -0.2) v = Math.min(v, Math.max(0, (gap - 7) * 0.16 + Math.min(o.v, 0.4)));
    }
    for (const me of swimmers) if (me && me.y < RIVER.y + 1.2) {
      const dx = me.x - b.x, dz = me.z - b.z, u = dx * c - dz * n, w = Math.abs(dx * n + dz * c);
      if (u > 0 && w < b.T.B && u < b.T.L / 2 + 26) v = Math.min(v, Math.max(0, (u - b.T.L / 2 - 5) * 0.14));
    }
    ZONES.forEach((z2, i) => {
      const inn = (x, q, m) => x > z2[0] - m && x < z2[2] + m && q > z2[1] - m && q < z2[3] + m, p = pt(b.R, b.s + b.T.L / 2 + 16, [0, 0]), here = inn(b.x, b.z, b.T.L / 2), soon = inn(p[0], p[1], 0);
      if (self2.hold[i] === b && !here && !soon) self2.hold[i] = null;
      if (soon || here) {
        if (!self2.hold[i]) self2.hold[i] = b;
        if (self2.hold[i] !== b && !inn(b.x, b.z, 0)) v = Math.min(v, 0);
      }
    });
    const bend = pt(b.R, b.s + 10, [0, 0]), y2 = Math.atan2(-(bend[1] - b.z), bend[0] - b.x);
    let tw = y2 - b.yaw;
    tw -= Math.round(tw / 6.28318) * 6.28318;
    v = Math.min(v, b.T.v * (1 - 0.62 * Math.min(1, Math.abs(tw) * 1.4)));
    b.v += clamp4(v - b.v, -(v < b.v - 1.5 ? 0.7 : 0.34) * dt, 0.22 * dt);
    b.v = Math.max(0, b.v);
    b.s += b.v * dt;
    at(b);
  }
}

// src/net/airfield.js
var z = 150;
var x1 = -760;
var x0 = -1430;
var A1 = -812;
var GZ = z + 98;
var AIR = { x0, x1, z, half: 11.5, apron: [A1 - 118, A1], box: { x0: x0 - 90, x1: -638, z0: z - 66, z1: z + 148 }, gate: [-646, GZ], lane: [[A1 + 34, GZ - 3.2, -613, GZ + 3.2]], path: [[-613, GZ], [-646, GZ], [A1 + 30, GZ], [A1 + 4, GZ], [A1 - 8, z + 86], [A1 - 8, z + 52], [x1 - 34, z + 52]], turn: [-615.5, 270] };
var STANDS = Array.from({ length: 8 }, (_, i) => ({ x: x0 + 14 + i * 18.5, z: z + 57, yaw: Math.PI / 2 }));
var LINE = { z: z + 30, x0: x0 - 6, x1: x0 + 156, w: 7, ends: [x0 + 2, x0 + 149] };

// src/net/citytab.js
var TAB = [[-1475.5, 858.5, -1464.5, 865.5, 0, 3.3, 0, 2, 1, 1, 0, 0], [-1366.5, 1092, -1353.5, 1100, 0, 3.6, 0, 2, 1, 1, 0, 0], [-1187, 1069.3, -1179, 1074.7, 0.1, 3.1, 0, 1, 1, 1, 0, 0], [-1032.53, 880.92, -1019.47, 891.08, 0.15, 8.25, 0, 2, 2, 2, [[-1032.53, 880.92, -1019.47, 891.08, 0.77, 6.57], [-1032.53, 880.92, -1019.47, 891.08, 0.15, 8.25]], 0], [-1008, 868, -992, 892, 0, 6, 0, 3, 4, 2, 0, 0], [-988.1, 873.9, -983.9, 878.1, 0, 15, 2, 1, 1, 4, 0, 0], [-982.1, 873.9, -977.9, 878.1, 0, 12, 2, 1, 1, 4, 0, 0], [-926, 210.8, -918, 213.2, 0.1, 2.9, 4, 1, 1, 1, 0, 0], [-926, 214, -918, 216.4, 0.1, 2.9, 4, 1, 1, 1, 0, 0], [-917, -30.01, -887, -26.11, 1.19, 3.69, 4, 5, 1, 1, 0, 0], [-913.9, 253.1, -910.1, 256.9, 0, 2.4, 4, 1, 1, 1, 0, 0], [-890.9, 223.1, -887.1, 226.9, 0, 2.4, 4, 1, 1, 1, 0, 0], [-875, -30.01, -845, -26.11, 0.59, 3.09, 4, 5, 1, 1, 0, 0], [-873.9, 223.1, -870.1, 226.9, 0, 2.4, 4, 1, 1, 1, 0, 0], [-844.99, 1382.6, -834.01, 1395.2, 0.16, 8.38, 0, 2, 2, 2, [[-844.99, 1382.6, -834.01, 1395.2, 0.77, 6.57], [-844.99, 1382.6, -834.01, 1395.2, 0.16, 8.38]], 0], [-844.98, 1083.24, -834.02, 1096.24, 0.16, 8.38, 2, 2, 2, 2, [[-844.98, 1083.24, -834.02, 1096.24, 0.77, 6.57], [-844.98, 1083.24, -834.02, 1096.24, 0.16, 8.38]], 0], [-844.98, 1186.47, -834.02, 1198.13, 0.16, 8.38, 0, 2, 2, 2, [[-844.98, 1186.47, -834.02, 1198.13, 0.77, 6.57], [-844.98, 1186.47, -834.02, 1198.13, 0.16, 8.38]], 0], [-844.92, 961.6, -834.08, 973, 0.16, 8.36, 0, 2, 2, 2, [[-844.92, 961.6, -834.08, 973, 0.77, 6.57], [-844.92, 961.6, -834.08, 973, 0.16, 8.36]], 0], [-844.92, 1284.2, -834.08, 1295.97, 0.16, 8.36, 2, 2, 2, 2, [[-844.92, 1284.2, -834.08, 1295.97, 0.77, 6.57], [-844.92, 1284.2, -834.08, 1295.97, 0.16, 8.36]], 0], [-844.88, 1108.16, -834.12, 1121.32, 0.16, 8.34, 0, 2, 2, 2, [[-844.88, 1108.16, -834.12, 1121.32, 0.77, 6.57], [-844.88, 1108.16, -834.12, 1121.32, 0.16, 8.34]], 0], [-844.86, 1358.21, -834.14, 1369.59, 0.16, 8.34, 0, 2, 2, 2, [[-844.86, 1358.21, -834.14, 1369.59, 0.77, 6.57], [-844.86, 1358.21, -834.14, 1369.59, 0.16, 8.34]], 0], [-844.86, 1508.06, -834.14, 1521.49, 0.16, 8.34, 0, 2, 2, 2, [[-844.86, 1508.06, -834.14, 1521.49, 0.77, 6.57], [-844.86, 1508.06, -834.14, 1521.49, 0.16, 8.34]], 0], [-844.78, 986.29, -834.22, 998.31, 0.16, 8.31, 0, 2, 2, 2, [[-844.78, 986.29, -834.22, 998.31, 0.77, 6.57], [-844.78, 986.29, -834.22, 998.31, 0.16, 8.31]], 0], [-844.78, 1058.6, -834.22, 1070.88, 0.16, 8.31, 0, 2, 2, 2, [[-844.78, 1058.6, -834.22, 1070.88, 0.77, 6.57], [-844.78, 1058.6, -834.22, 1070.88, 0.16, 8.31]], 0], [-844.65, 1210.61, -834.35, 1223.99, 0.15, 8.27, 0, 2, 2, 2, [[-844.65, 1210.61, -834.35, 1223.99, 0.77, 6.57], [-844.65, 1210.61, -834.35, 1223.99, 0.15, 8.27]], 0], [-844.47, 1484.01, -834.53, 1495.55, 0.15, 8.21, 0, 2, 2, 2, [[-844.47, 1484.01, -834.53, 1495.55, 0.77, 6.57], [-844.47, 1484.01, -834.53, 1495.55, 0.15, 8.21]], 0], [-844.44, 1011.1, -834.56, 1023.5, 0.15, 8.2, 2, 2, 2, 2, [[-844.44, 1011.1, -834.56, 1023.5, 0.77, 6.57], [-844.44, 1011.1, -834.56, 1023.5, 0.15, 8.2]], 0], [-844.35, 1309.13, -834.65, 1321.04, 0.15, 8.17, 0, 2, 2, 2, [[-844.35, 1309.13, -834.65, 1321.04, 0.77, 6.57], [-844.35, 1309.13, -834.65, 1321.04, 0.15, 8.17]], 0], [-844.34, 1408.17, -834.66, 1419.63, 0.15, 8.17, 0, 2, 2, 2, [[-844.34, 1408.17, -834.66, 1419.63, 0.77, 6.57], [-844.34, 1408.17, -834.66, 1419.63, 0.15, 8.17]], 0], [-844.17, 1259.04, -834.83, 1271.13, 0.14, 8.11, 0, 2, 2, 2, [[-844.17, 1259.04, -834.83, 1271.13, 0.77, 6.57], [-844.17, 1259.04, -834.83, 1271.13, 0.14, 8.11]], 0], [-844.1, 1458.76, -834.9, 1470.8, 0.14, 8.09, 0, 2, 2, 2, [[-844.1, 1458.76, -834.9, 1470.8, 0.77, 6.57], [-844.1, 1458.76, -834.9, 1470.8, 0.14, 8.09]], 0], [-844.02, 1160.3, -834.98, 1174.3, 0.14, 8.06, 0, 2, 3, 2, [[-844.02, 1160.3, -834.98, 1174.3, 0.77, 6.57], [-844.02, 1160.3, -834.98, 1174.3, 0.14, 8.06]], 0], [-842.94, 236.46, -837.06, 239.54, 0, 2.4, 4, 1, 1, 1, 0, 0], [-842.6, 973.5, -836.4, 979.9, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 998.5, -836.4, 1004.9, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1023.5, -836.4, 1029.9, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1070.94, -836.4, 1077.34, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1095.94, -836.4, 1102.34, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1120.94, -836.4, 1127.34, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1173.5, -836.4, 1179.9, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1198.5, -836.4, 1204.9, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1223.5, -836.4, 1229.9, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1271.29, -836.4, 1277.69, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1296.29, -836.4, 1302.69, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1321.29, -836.4, 1327.69, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1370.1, -836.4, 1376.5, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1395.1, -836.4, 1401.5, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1420.1, -836.4, 1426.5, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1470.98, -836.4, 1477.38, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1495.98, -836.4, 1502.38, 0, 3, 0, 1, 1, 1, 0, 0], [-842.6, 1520.98, -836.4, 1527.38, 0, 3, 0, 1, 1, 1, 0, 0], [-839.9, 223.1, -836.1, 226.9, 0, 2.4, 4, 1, 1, 1, 0, 0], [-829, 250.5, -815, 261.5, 0.02, 12.4, 2, 3, 2, 4, [[-829, 250.5, -815, 261.5, 0.02, 4], [-827, 252.5, -821, 258.5, 4, 9.4], [-827.7, 251.8, -820.3, 259.2, 9.4, 12.4]], 0], [-805.96, 1108.58, -795.04, 1120.9, 0.16, 8.37, 0, 2, 2, 2, [[-805.96, 1108.58, -795.04, 1120.9, 0.77, 6.57], [-805.96, 1108.58, -795.04, 1120.9, 0.16, 8.37]], 0], [-805.89, 1160.65, -795.11, 1173.95, 0.16, 8.35, 0, 2, 2, 2, [[-805.89, 1160.65, -795.11, 1173.95, 0.77, 6.57], [-805.89, 1160.65, -795.11, 1173.95, 0.16, 8.35]], 0], [-805.88, 1185.44, -795.12, 1199.16, 0.16, 8.35, 0, 2, 2, 2, [[-805.88, 1185.44, -795.12, 1199.16, 0.77, 6.57], [-805.88, 1185.44, -795.12, 1199.16, 0.16, 8.35]], 0], [-805.78, 1058.95, -795.22, 1070.54, 0.16, 8.31, 0, 2, 2, 2, [[-805.78, 1058.95, -795.22, 1070.54, 0.77, 6.57], [-805.78, 1058.95, -795.22, 1070.54, 0.16, 8.31]], 0], [-805.72, 1259.41, -795.28, 1270.76, 0.16, 8.29, 2, 2, 2, 2, [[-805.72, 1259.41, -795.28, 1270.76, 0.77, 6.57], [-805.72, 1259.41, -795.28, 1270.76, 0.16, 8.29]], 0], [-805.64, 960.34, -795.36, 974.26, 0.15, 8.27, 2, 2, 3, 2, [[-805.64, 960.34, -795.36, 974.26, 0.77, 6.57], [-805.64, 960.34, -795.36, 974.26, 0.15, 8.27]], 0], [-805.64, 1508.62, -795.36, 1520.94, 0.15, 8.27, 2, 2, 2, 2, [[-805.64, 1508.62, -795.36, 1520.94, 0.77, 6.57], [-805.64, 1508.62, -795.36, 1520.94, 0.15, 8.27]], 0], [-805.61, 1283.37, -795.39, 1296.81, 0.15, 8.26, 0, 2, 2, 2, [[-805.61, 1283.37, -795.39, 1296.81, 0.77, 6.57], [-805.61, 1283.37, -795.39, 1296.81, 0.15, 8.26]], 0], [-805.59, 1210.69, -795.41, 1223.91, 0.15, 8.25, 2, 2, 2, 2, [[-805.59, 1210.69, -795.41, 1223.91, 0.77, 6.57], [-805.59, 1210.69, -795.41, 1223.91, 0.15, 8.25]], 0], [-805.43, 1458.93, -795.57, 1470.63, 0.15, 8.2, 0, 2, 2, 2, [[-805.43, 1458.93, -795.57, 1470.63, 0.77, 6.57], [-805.43, 1458.93, -795.57, 1470.63, 0.15, 8.2]], 0], [-805.27, 1084.24, -795.73, 1095.25, 0.14, 8.14, 0, 2, 2, 2, [[-805.27, 1084.24, -795.73, 1095.25, 0.77, 6.57], [-805.27, 1084.24, -795.73, 1095.25, 0.14, 8.14]], 0], [-805.21, 1382.28, -795.79, 1395.52, 0.14, 8.12, 0, 2, 2, 2, [[-805.21, 1382.28, -795.79, 1395.52, 0.77, 6.57], [-805.21, 1382.28, -795.79, 1395.52, 0.14, 8.12]], 0], [-805.19, 985.91, -795.81, 998.69, 0.14, 8.12, 0, 2, 2, 2, [[-805.19, 985.91, -795.81, 998.69, 0.77, 6.57], [-805.19, 985.91, -795.81, 998.69, 0.14, 8.12]], 0], [-805.08, 1483.49, -795.92, 1496.07, 0.14, 8.08, 2, 2, 2, 2, [[-805.08, 1483.49, -795.92, 1496.07, 0.77, 6.57], [-805.08, 1483.49, -795.92, 1496.07, 0.14, 8.08]], 0], [-805.01, 1407.02, -795.99, 1420.78, 0.14, 8.06, 2, 2, 3, 2, [[-805.01, 1407.02, -795.99, 1420.78, 0.77, 6.57], [-805.01, 1407.02, -795.99, 1420.78, 0.14, 8.06]], 0], [-803.6, 973.5, -797.4, 979.9, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 998.5, -797.4, 1004.9, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1070.94, -797.4, 1077.34, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1095.94, -797.4, 1102.34, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1120.94, -797.4, 1127.34, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1173.5, -797.4, 1179.9, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1198.5, -797.4, 1204.9, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1223.5, -797.4, 1229.9, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1271.29, -797.4, 1277.69, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1296.29, -797.4, 1302.69, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1395.1, -797.4, 1401.5, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1420.1, -797.4, 1426.5, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1470.98, -797.4, 1477.38, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1495.98, -797.4, 1502.38, 0, 3, 0, 1, 1, 1, 0, 0], [-803.6, 1520.98, -797.4, 1527.38, 0, 3, 0, 1, 1, 1, 0, 0], [-802.25, 1354.83, -789.95, 1364.17, 0.14, 8.11, 0, 2, 2, 2, [[-802.25, 1354.83, -789.95, 1364.17, 0.77, 6.57], [-802.25, 1354.83, -789.95, 1364.17, 0.14, 8.11]], 0], [-802.09, 1316, -790.11, 1325, 0.14, 8.06, 0, 2, 2, 2, [[-802.09, 1316, -790.11, 1325, 0.77, 6.57], [-802.09, 1316, -790.11, 1325, 0.14, 8.06]], 0], [-800.32, 1014.65, -789.17, 1024.93, 0.15, 8.27, 0, 2, 2, 2, [[-800.32, 1014.65, -789.17, 1024.93, 0.77, 6.57], [-800.32, 1014.65, -789.17, 1024.93, 0.15, 8.27]], 0], [-789.8, 1317.3, -783.6, 1323.7, 0, 3, 0, 1, 1, 1, 0, 0], [-789.8, 1356.3, -783.6, 1362.7, 0, 3, 0, 1, 1, 1, 0, 0], [-788.45, 1016.59, -782.25, 1022.99, 0, 3, 0, 1, 1, 1, 0, 0], [-787.9, 1214.87, -776.41, 1224.35, 0.14, 8.13, 0, 2, 2, 2, [[-787.9, 1214.87, -776.41, 1224.35, 0.77, 6.57], [-787.9, 1214.87, -776.41, 1224.35, 0.14, 8.13]], 0], [-786.17, 1058.96, -773.33, 1069.59, 0.16, 8.32, 0, 2, 2, 2, [[-786.17, 1058.96, -773.33, 1069.59, 0.77, 6.57], [-786.17, 1058.96, -773.33, 1069.59, 0.16, 8.32]], 0], [-784.36, 1458.56, -770.88, 1468.35, 0.15, 8.19, 2, 2, 2, 2, [[-784.36, 1458.56, -770.88, 1468.35, 0.77, 6.57], [-784.36, 1458.56, -770.88, 1468.35, 0.15, 8.19]], 0], [-777.25, 1354.06, -764.95, 1364.94, 0.16, 8.36, 2, 2, 2, 2, [[-777.25, 1354.06, -764.95, 1364.94, 0.77, 6.57], [-777.25, 1354.06, -764.95, 1364.94, 0.16, 8.36]], 0], [-777.24, 1315.34, -764.96, 1325.66, 0.15, 8.27, 0, 2, 2, 2, [[-777.24, 1315.34, -764.96, 1325.66, 0.77, 6.57], [-777.24, 1315.34, -764.96, 1325.66, 0.15, 8.27]], 0], [-775.85, 1216.41, -769.65, 1222.81, 0, 3, 0, 1, 1, 1, 0, 0], [-773.45, 1061.08, -767.25, 1067.48, 0, 3, 0, 1, 1, 1, 0, 0], [-771.32, 1460.26, -765.12, 1466.66, 0, 3, 0, 1, 1, 1, 0, 0], [-771.06, 1023.02, -757.64, 1033.43, 0.16, 8.29, 2, 2, 2, 2, [[-771.06, 1023.02, -757.64, 1033.43, 0.77, 6.57], [-771.06, 1023.02, -757.64, 1033.43, 0.16, 8.29]], 0], [-768.89, -141, -764.21, -115, 0.74, 3.66, 4, 1, 5, 1, 0, 0], [-768.89, -107, -764.21, -81, 0.62, 3.54, 4, 1, 5, 1, 0, 0], [-767.74, 1247.46, -755.33, 1258.44, 0.16, 8.38, 0, 2, 2, 2, [[-767.74, 1247.46, -755.33, 1258.44, 0.77, 6.57], [-767.74, 1247.46, -755.33, 1258.44, 0.16, 8.38]], 0], [-764.8, 1317.3, -758.6, 1323.7, 0, 3, 0, 1, 1, 1, 0, 0], [-764.8, 1356.3, -758.6, 1362.7, 0, 3, 0, 1, 1, 1, 0, 0], [-763.26, 1199.36, -750.63, 1208.9, 0.14, 8.14, 0, 2, 2, 2, [[-763.26, 1199.36, -750.63, 1208.9, 0.77, 6.57], [-763.26, 1199.36, -750.63, 1208.9, 0.14, 8.14]], 0], [-761, 1398, -699, 1432, 0, 11, 1, 11, 6, 3, [[-761, 1398, -699, 1420, 0, 8], [-759, 1398, -737, 1432, 0, 11]], 0], [-759.5, -165, -752.5, -159, 0.88, 7.58, 0, 1, 1, 2, [[-759, -164.5, -753, -159.5, 0.88, 4.58], [-759.5, -165, -752.5, -159, 4.58, 7.58]], 0], [-758.05, 1025.03, -751.85, 1031.43, 0, 3, 0, 1, 1, 1, 0, 0], [-755.24, 1249.75, -749.04, 1256.15, 0, 3, 0, 1, 1, 1, 0, 0], [-754.71, 1067.41, -743.69, 1077.17, 0.15, 8.18, 0, 2, 2, 2, [[-754.71, 1067.41, -743.69, 1077.17, 0.77, 6.57], [-754.71, 1067.41, -743.69, 1077.17, 0.15, 8.18]], 0], [-753.32, 1464.68, -742.26, 1474.71, 0.15, 8.22, 2, 2, 2, 2, [[-753.32, 1464.68, -742.26, 1474.71, 0.77, 6.57], [-753.32, 1464.68, -742.26, 1474.71, 0.15, 8.22]], 0], [-753.18, 1027.81, -740.73, 1038.5, 0.16, 8.33, 2, 2, 2, 2, [[-753.18, 1027.81, -740.73, 1038.5, 0.77, 6.57], [-753.18, 1027.81, -740.73, 1038.5, 0.16, 8.33]], 0], [-751.79, 1236.41, -738.03, 1246.47, 0.15, 8.23, 0, 3, 2, 2, [[-751.79, 1236.41, -738.03, 1246.47, 0.77, 6.57], [-751.79, 1236.41, -738.03, 1246.47, 0.15, 8.23]], 0], [-751.73, 1315.49, -740.47, 1325.51, 0.15, 8.22, 0, 2, 2, 2, [[-751.73, 1315.49, -740.47, 1325.51, 0.77, 6.57], [-751.73, 1315.49, -740.47, 1325.51, 0.15, 8.22]], 0], [-750.65, 1200.93, -744.45, 1207.33, 0, 3, 0, 1, 1, 1, 0, 0], [-742.9, 1069.09, -736.7, 1075.49, 0, 3, 0, 1, 1, 1, 0, 0], [-741.49, 1466.5, -735.29, 1472.9, 0, 3, 0, 1, 1, 1, 0, 0], [-740.65, 1029.96, -734.45, 1036.36, 0, 3, 0, 1, 1, 1, 0, 0], [-739.8, 1317.3, -733.6, 1323.7, 0, 3, 0, 1, 1, 1, 0, 0], [-738.61, 1238.24, -732.41, 1244.64, 0, 3, 0, 1, 1, 1, 0, 0], [-736, 984, -710, 998, 0.17, 5, 1, 5, 3, 1, 0, 0], [-733.85, 1262.13, -721.57, 1271.62, 0.14, 8.14, 0, 2, 2, 2, [[-733.85, 1262.13, -721.57, 1271.62, 0.77, 6.57], [-733.85, 1262.13, -721.57, 1271.62, 0.14, 8.14]], 0], [-727.73, 1315.4, -714.47, 1325.6, 0.15, 8.25, 0, 2, 2, 2, [[-727.73, 1315.4, -714.47, 1325.6, 0.77, 6.57], [-727.73, 1315.4, -714.47, 1325.6, 0.15, 8.25]], 0], [-725.73, 1461.59, -712.96, 1472.06, 0.16, 8.3, 0, 2, 2, 2, [[-725.73, 1461.59, -712.96, 1472.06, 0.77, 6.57], [-725.73, 1461.59, -712.96, 1472.06, 0.16, 8.3]], 0], [-721.41, 1263.67, -715.21, 1270.07, 0, 3, 0, 1, 1, 1, 0, 0], [-719.93, 1214.1, -710.45, 1227.59, 0.14, 8.13, 0, 2, 2, 2, [[-719.93, 1214.1, -710.45, 1227.59, 0.77, 6.57], [-719.93, 1214.1, -710.45, 1227.59, 0.14, 8.13]], 0], [-718.29, 1227.04, -712.09, 1233.44, 0, 3, 0, 1, 1, 1, 0, 0], [-714.8, 1317.3, -708.6, 1323.7, 0, 3, 0, 1, 1, 1, 0, 0], [-713.04, 1463.62, -706.84, 1470.02, 0, 3, 0, 1, 1, 1, 0, 0], [-707.27, 1233.39, -694.53, 1243.16, 0.15, 8.18, 2, 2, 2, 2, [[-707.27, 1233.39, -694.53, 1243.16, 0.77, 6.57], [-707.27, 1233.39, -694.53, 1243.16, 0.15, 8.18]], 0], [-702.39, 1315.15, -689.81, 1325.85, 0.16, 8.33, 0, 2, 2, 2, [[-702.39, 1315.15, -689.81, 1325.85, 0.77, 6.57], [-702.39, 1315.15, -689.81, 1325.85, 0.16, 8.33]], 0], [-701.79, 1354.55, -690.41, 1364.45, 0.15, 8.2, 0, 2, 2, 2, [[-701.79, 1354.55, -690.41, 1364.45, 0.77, 6.57], [-701.79, 1354.55, -690.41, 1364.45, 0.15, 8.2]], 0], [-697.5, -148.5, -694.5, -143.5, 0.06, 2.86, 4, 1, 1, 1, 0, 0], [-697.5, -139.5, -694.5, -134.5, 0.06, 2.86, 4, 1, 1, 1, 0, 0], [-697.5, -130.5, -694.5, -125.5, 0.06, 2.86, 4, 1, 1, 1, 0, 0], [-694.6, 1235.07, -688.4, 1241.47, 0, 3, 0, 1, 1, 1, 0, 0], [-690.1, -89.3, -685.9, -84.3, -0.2, 3, 0, 1, 1, 1, 0, 0], [-689.8, 1317.3, -683.6, 1323.7, 0, 3, 0, 1, 1, 1, 0, 0], [-689.8, 1356.3, -683.6, 1362.7, 0, 3, 0, 1, 1, 1, 0, 0], [-687.78, 1265.08, -674.82, 1275.27, 0.15, 8.25, 0, 2, 2, 2, [[-687.78, 1265.08, -674.82, 1275.27, 0.77, 6.57], [-687.78, 1265.08, -674.82, 1275.27, 0.15, 8.25]], 0], [-683.02, 1216.82, -670.16, 1226.32, 0.14, 8.14, 0, 2, 2, 2, [[-683.02, 1216.82, -670.16, 1226.32, 0.77, 6.57], [-683.02, 1216.82, -670.16, 1226.32, 0.14, 8.14]], 0], [-677.25, 1354.77, -664.95, 1364.23, 0.14, 8.13, 0, 2, 2, 2, [[-677.25, 1354.77, -664.95, 1364.23, 0.77, 6.57], [-677.25, 1354.77, -664.95, 1364.23, 0.14, 8.13]], 0], [-676.98, 1315.93, -665.22, 1325.07, 0.14, 8.08, 0, 2, 2, 2, [[-676.98, 1315.93, -665.22, 1325.07, 0.77, 6.57], [-676.98, 1315.93, -665.22, 1325.07, 0.14, 8.08]], 0], [-675, 1266.98, -668.8, 1273.38, 0, 3, 0, 1, 1, 1, 0, 0], [-671.66, 1254.04, -658.73, 1264.12, 0.15, 8.23, 0, 2, 2, 2, [[-671.66, 1254.04, -658.73, 1264.12, 0.77, 6.57], [-671.66, 1254.04, -658.73, 1264.12, 0.15, 8.23]], 0], [-670.29, 1218.37, -664.09, 1224.77, 0, 3, 0, 1, 1, 1, 0, 0], [-664.8, 1317.3, -658.6, 1323.7, 0, 3, 0, 1, 1, 1, 0, 0], [-664.8, 1356.3, -658.6, 1362.7, 0, 3, 0, 1, 1, 1, 0, 0], [-658.89, 1255.88, -652.69, 1262.28, 0, 3, 0, 1, 1, 1, 0, 0], [-627.12, 1111.11, -619.02, 1121.73, 0.17, 8.44, 0, 1, 2, 2, [[-627.12, 1111.11, -619.02, 1121.73, 0.77, 6.57], [-627.12, 1111.11, -619.02, 1121.73, 0.17, 8.44]], 0], [-627.03, 1014.41, -619.1, 1026.23, 0.17, 8.4, 2, 1, 2, 2, [[-627.03, 1014.41, -619.1, 1026.23, 0.77, 6.57], [-627.03, 1014.41, -619.1, 1026.23, 0.17, 8.4]], 0], [-627.01, 1315.14, -619.13, 1325.7, 0.17, 5.49, 0, 1, 2, 2, [[-627.01, 1315.14, -619.13, 1325.7, 0.77, 3.67], [-627.01, 1315.14, -619.13, 1325.7, 0.17, 5.49]], 0], [-626.92, 957.2, -619.21, 969.96, 0.16, 8.35, 2, 1, 2, 2, [[-626.92, 957.2, -619.21, 969.96, 0.77, 6.57], [-626.92, 957.2, -619.21, 969.96, 0.16, 8.35]], 0], [-626.8, 1158.17, -619.33, 1168.99, 0.16, 5.4, 2, 1, 2, 2, [[-626.8, 1158.17, -619.33, 1168.99, 0.77, 3.67], [-626.8, 1158.17, -619.33, 1168.99, 0.16, 5.4]], 0], [-626.76, 1253.54, -619.38, 1265.82, 0.15, 8.27, 2, 1, 2, 2, [[-626.76, 1253.54, -619.38, 1265.82, 0.77, 6.57], [-626.76, 1253.54, -619.38, 1265.82, 0.15, 8.27]], 0], [-626.65, 1214.64, -619.49, 1226, 0.15, 5.32, 0, 1, 2, 2, [[-626.65, 1214.64, -619.49, 1226, 0.77, 3.67], [-626.65, 1214.64, -619.49, 1226, 0.15, 5.32]], 0], [-626.63, 1510.59, -619.5, 1522.25, 0.15, 5.32, 0, 1, 2, 2, [[-626.63, 1510.59, -619.5, 1522.25, 0.77, 3.67], [-626.63, 1510.59, -619.5, 1522.25, 0.15, 5.32]], 0], [-626.52, 1053.7, -619.62, 1065.66, 0.14, 8.16, 0, 1, 2, 2, [[-626.52, 1053.7, -619.62, 1065.66, 0.77, 6.57], [-626.52, 1053.7, -619.62, 1065.66, 0.14, 8.16]], 0], [-626.47, 1453.62, -619.67, 1465.74, 0.14, 5.24, 0, 1, 2, 1, [[-626.47, 1453.62, -619.67, 1465.74, 0.77, 3.67], [-626.47, 1453.62, -619.67, 1465.74, 0.14, 5.24]], 0], [-622.64, 982.75, -616.64, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 995.15, -616.64, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1078.85, -616.64, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1091.25, -616.64, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1182.75, -616.64, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1195.15, -616.64, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1280.85, -616.64, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1293.25, -616.64, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1478.85, -616.64, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-622.64, 1491.25, -616.64, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-613.59, 1314.99, -605.54, 1325.85, 0.17, 8.43, 2, 1, 2, 2, [[-613.59, 1314.99, -605.54, 1325.85, 0.77, 6.57], [-613.59, 1314.99, -605.54, 1325.85, 0.17, 8.43]], 0], [-613.59, 1510.19, -605.54, 1522.65, 0.17, 8.43, 0, 1, 2, 2, [[-613.59, 1510.19, -605.54, 1522.65, 0.77, 6.57], [-613.59, 1510.19, -605.54, 1522.65, 0.17, 8.43]], 0], [-613.57, 1054.4, -605.56, 1064.96, 0.17, 5.52, 0, 1, 2, 2, [[-613.57, 1054.4, -605.56, 1064.96, 0.77, 3.67], [-613.57, 1054.4, -605.56, 1064.96, 0.17, 5.52]], 0], [-613.57, 1214.31, -605.56, 1226.33, 0.17, 8.42, 0, 1, 2, 2, [[-613.57, 1214.31, -605.56, 1226.33, 0.77, 6.57], [-613.57, 1214.31, -605.56, 1226.33, 0.17, 8.42]], 0], [-613.37, 1158.05, -605.76, 1169.11, 0.16, 5.43, 0, 1, 2, 2, [[-613.37, 1158.05, -605.76, 1169.11, 0.77, 3.67], [-613.37, 1158.05, -605.76, 1169.11, 0.16, 5.43]], 0], [-613.21, 1453.26, -605.91, 1466.1, 0.15, 5.36, 0, 1, 2, 2, [[-613.21, 1453.26, -605.91, 1466.1, 0.77, 3.67], [-613.21, 1453.26, -605.91, 1466.1, 0.15, 5.36]], 0], [-613.08, 957.78, -606.04, 969.38, 0.15, 8.2, 2, 1, 2, 2, [[-613.08, 957.78, -606.04, 969.38, 0.77, 6.57], [-613.08, 957.78, -606.04, 969.38, 0.15, 8.2]], 0], [-613.06, 1014.06, -606.06, 1026.58, 0.15, 8.19, 0, 1, 2, 2, [[-613.06, 1014.06, -606.06, 1026.58, 0.77, 6.57], [-613.06, 1014.06, -606.06, 1026.58, 0.15, 8.19]], 0], [-613.04, 1110.31, -606.09, 1122.53, 0.15, 8.18, 0, 1, 2, 2, [[-613.04, 1110.31, -606.09, 1122.53, 0.77, 6.57], [-613.04, 1110.31, -606.09, 1122.53, 0.15, 8.18]], 0], [-613.02, 1254.16, -606.1, 1265.2, 0.15, 8.17, 0, 1, 2, 2, [[-613.02, 1254.16, -606.1, 1265.2, 0.77, 6.57], [-613.02, 1254.16, -606.1, 1265.2, 0.15, 8.17]], 0], [-609.13, 982.75, -603.13, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 995.15, -603.13, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1078.85, -603.13, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1091.25, -603.13, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1182.75, -603.13, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1195.15, -603.13, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1280.85, -603.13, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1293.25, -603.13, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1478.85, -603.13, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-609.13, 1491.25, -603.13, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-600.15, 1157.72, -591.96, 1169.44, 0.17, 8.46, 0, 1, 2, 2, [[-600.15, 1157.72, -591.96, 1169.44, 0.77, 6.57], [-600.15, 1157.72, -591.96, 1169.44, 0.17, 8.46]], 0], [-600.11, 1014.5, -592.01, 1026.14, 0.17, 8.44, 0, 1, 2, 2, [[-600.11, 1014.5, -592.01, 1026.14, 0.77, 6.57], [-600.11, 1014.5, -592.01, 1026.14, 0.17, 8.44]], 0], [-600.01, 1253.5, -592.11, 1265.86, 0.17, 8.4, 0, 1, 2, 2, [[-600.01, 1253.5, -592.11, 1265.86, 0.77, 6.57], [-600.01, 1253.5, -592.11, 1265.86, 0.17, 8.4]], 0], [-599.96, 1511.06, -592.15, 1521.78, 0.16, 5.47, 0, 1, 2, 2, [[-599.96, 1511.06, -592.15, 1521.78, 0.77, 3.67], [-599.96, 1511.06, -592.15, 1521.78, 0.16, 5.47]], 0], [-599.95, 957.78, -592.17, 969.38, 0.16, 5.47, 0, 1, 2, 2, [[-599.95, 957.78, -592.17, 969.38, 0.77, 3.67], [-599.95, 957.78, -592.17, 969.38, 0.16, 5.47]], 0], [-599.78, 1314.84, -592.34, 1326, 0.16, 8.29, 0, 1, 2, 2, [[-599.78, 1314.84, -592.34, 1326, 0.77, 6.57], [-599.78, 1314.84, -592.34, 1326, 0.16, 8.29]], 0], [-599.74, 1110.84, -592.37, 1122, 0.15, 8.27, 2, 1, 2, 2, [[-599.74, 1110.84, -592.37, 1122, 0.77, 6.57], [-599.74, 1110.84, -592.37, 1122, 0.15, 8.27]], 0], [-599.73, 1214.75, -592.38, 1225.89, 0.15, 5.37, 0, 1, 2, 2, [[-599.73, 1214.75, -592.38, 1225.89, 0.77, 3.67], [-599.73, 1214.75, -592.38, 1225.89, 0.15, 5.37]], 0], [-599.52, 1454.07, -592.6, 1465.29, 0.15, 8.17, 0, 1, 2, 2, [[-599.52, 1454.07, -592.6, 1465.29, 0.77, 6.57], [-599.52, 1454.07, -592.6, 1465.29, 0.15, 8.17]], 0], [-599.47, 1054.12, -592.64, 1065.24, 0.14, 5.25, 2, 1, 2, 2, [[-599.47, 1054.12, -592.64, 1065.24, 0.77, 3.67], [-599.47, 1054.12, -592.64, 1065.24, 0.14, 5.25]], 0], [-595.63, 982.75, -589.63, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 995.15, -589.63, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1078.85, -589.63, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1091.25, -589.63, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1182.75, -589.63, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1195.15, -589.63, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1280.85, -589.63, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1293.25, -589.63, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1478.85, -589.63, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-595.63, 1491.25, -589.63, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-593, 654.55, -577, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-593, 678.55, -577, 681.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-593, 702.55, -577, 705.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-593, 726.55, -577, 729.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-593, 750.55, -577, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-586.56, 1158.05, -578.55, 1169.11, 0.17, 5.52, 2, 1, 2, 2, [[-586.56, 1158.05, -578.55, 1169.11, 0.77, 3.67], [-586.56, 1158.05, -578.55, 1169.11, 0.17, 5.52]], 0], [-586.46, 957.67, -578.65, 969.49, 0.16, 8.38, 0, 1, 2, 2, [[-586.46, 957.67, -578.65, 969.49, 0.77, 6.57], [-586.46, 957.67, -578.65, 969.49, 0.16, 8.38]], 0], [-586.46, 1053.99, -578.65, 1065.37, 0.16, 8.37, 0, 1, 2, 2, [[-586.46, 1053.99, -578.65, 1065.37, 0.77, 6.57], [-586.46, 1053.99, -578.65, 1065.37, 0.16, 8.37]], 0], [-586.43, 1313.96, -578.68, 1326.88, 0.16, 8.36, 0, 1, 2, 2, [[-586.43, 1313.96, -578.68, 1326.88, 0.77, 6.57], [-586.43, 1313.96, -578.68, 1326.88, 0.16, 8.36]], 0], [-586.36, 1510.15, -578.75, 1522.69, 0.16, 8.33, 0, 1, 2, 2, [[-586.36, 1510.15, -578.75, 1522.69, 0.77, 6.57], [-586.36, 1510.15, -578.75, 1522.69, 0.16, 8.33]], 0], [-586.33, 1014.45, -578.77, 1026.19, 0.16, 8.32, 0, 1, 2, 2, [[-586.33, 1014.45, -578.77, 1026.19, 0.77, 6.57], [-586.33, 1014.45, -578.77, 1026.19, 0.16, 8.32]], 0], [-586.33, 1214.23, -578.78, 1226.41, 0.16, 8.31, 0, 1, 2, 2, [[-586.33, 1214.23, -578.78, 1226.41, 0.77, 6.57], [-586.33, 1214.23, -578.78, 1226.41, 0.16, 8.31]], 0], [-586.31, 1254.02, -578.8, 1265.34, 0.16, 8.31, 0, 1, 2, 2, [[-586.31, 1254.02, -578.8, 1265.34, 0.77, 6.57], [-586.31, 1254.02, -578.8, 1265.34, 0.16, 8.31]], 0], [-586.22, 1110.18, -578.89, 1122.66, 0.15, 8.26, 2, 1, 2, 2, [[-586.22, 1110.18, -578.89, 1122.66, 0.77, 6.57], [-586.22, 1110.18, -578.89, 1122.66, 0.15, 8.26]], 0], [-586.11, 1453.3, -579, 1466.06, 0.15, 8.21, 2, 1, 2, 2, [[-586.11, 1453.3, -579, 1466.06, 0.77, 6.57], [-586.11, 1453.3, -579, 1466.06, 0.15, 8.21]], 0], [-582.12, 982.75, -576.12, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 995.15, -576.12, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1078.85, -576.12, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1091.25, -576.12, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1182.75, -576.12, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1195.15, -576.12, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1280.85, -576.12, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1293.25, -576.12, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1478.85, -576.12, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-582.12, 1491.25, -576.12, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-574, 654.55, -558, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-574, 702.55, -558, 705.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-573.01, 1111.14, -565.09, 1121.7, 0.17, 8.4, 0, 1, 2, 2, [[-573.01, 1111.14, -565.09, 1121.7, 0.77, 6.57], [-573.01, 1111.14, -565.09, 1121.7, 0.17, 8.4]], 0], [-572.89, 1053.73, -565.21, 1065.63, 0.16, 5.44, 0, 1, 2, 2, [[-572.89, 1053.73, -565.21, 1065.63, 0.77, 3.67], [-572.89, 1053.73, -565.21, 1065.63, 0.16, 5.44]], 0], [-572.86, 1253.58, -565.24, 1265.78, 0.16, 5.43, 2, 1, 2, 2, [[-572.86, 1253.58, -565.24, 1265.78, 0.77, 3.67], [-572.86, 1253.58, -565.24, 1265.78, 0.16, 5.43]], 0], [-572.84, 1013.97, -565.26, 1026.67, 0.16, 8.32, 0, 1, 2, 2, [[-572.84, 1013.97, -565.26, 1026.67, 0.77, 6.57], [-572.84, 1013.97, -565.26, 1026.67, 0.16, 8.32]], 0], [-572.78, 1215.01, -565.32, 1225.63, 0.16, 8.29, 0, 1, 2, 2, [[-572.78, 1215.01, -565.32, 1225.63, 0.77, 6.57], [-572.78, 1215.01, -565.32, 1225.63, 0.16, 8.29]], 0], [-572.76, 1510.02, -565.34, 1522.82, 0.16, 8.29, 0, 1, 2, 2, [[-572.76, 1510.02, -565.34, 1522.82, 0.77, 6.57], [-572.76, 1510.02, -565.34, 1522.82, 0.16, 8.29]], 0], [-572.66, 1157.9, -565.44, 1169.26, 0.15, 8.24, 0, 1, 2, 2, [[-572.66, 1157.9, -565.44, 1169.26, 0.77, 6.57], [-572.66, 1157.9, -565.44, 1169.26, 0.15, 8.24]], 0], [-572.55, 958.23, -565.55, 968.93, 0.15, 8.19, 0, 1, 2, 2, [[-572.55, 958.23, -565.55, 968.93, 0.77, 6.57], [-572.55, 958.23, -565.55, 968.93, 0.15, 8.19]], 0], [-572.47, 1453.88, -565.63, 1465.48, 0.14, 5.25, 0, 1, 2, 2, [[-572.47, 1453.88, -565.63, 1465.48, 0.77, 3.67], [-572.47, 1453.88, -565.63, 1465.48, 0.14, 5.25]], 0], [-572.45, 1314.78, -565.65, 1326.06, 0.14, 5.24, 2, 1, 2, 1, [[-572.45, 1314.78, -565.65, 1326.06, 0.77, 3.67], [-572.45, 1314.78, -565.65, 1326.06, 0.14, 5.24]], 0], [-568.62, 982.75, -562.62, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 995.15, -562.62, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1078.85, -562.62, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1091.25, -562.62, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1182.75, -562.62, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1195.15, -562.62, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1280.85, -562.62, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1293.25, -562.62, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1478.85, -562.62, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-568.62, 1491.25, -562.62, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-559.58, 1510.71, -551.51, 1522.13, 0.17, 8.43, 2, 1, 2, 2, [[-559.58, 1510.71, -551.51, 1522.13, 0.77, 6.57], [-559.58, 1510.71, -551.51, 1522.13, 0.17, 8.43]], 0], [-559.44, 1110.12, -551.65, 1122.72, 0.16, 8.37, 0, 1, 2, 2, [[-559.44, 1110.12, -551.65, 1122.72, 0.77, 6.57], [-559.44, 1110.12, -551.65, 1122.72, 0.16, 8.37]], 0], [-559.4, 1315.1, -551.69, 1325.74, 0.16, 8.35, 0, 1, 2, 2, [[-559.4, 1315.1, -551.69, 1325.74, 0.77, 6.57], [-559.4, 1315.1, -551.69, 1325.74, 0.16, 8.35]], 0], [-559.37, 1014.15, -551.72, 1026.49, 0.16, 8.34, 2, 1, 2, 2, [[-559.37, 1014.15, -551.72, 1026.49, 0.77, 6.57], [-559.37, 1014.15, -551.72, 1026.49, 0.16, 8.34]], 0], [-559.25, 957.66, -551.84, 969.5, 0.16, 8.28, 0, 1, 2, 2, [[-559.25, 957.66, -551.84, 969.5, 0.77, 6.57], [-559.25, 957.66, -551.84, 969.5, 0.16, 8.28]], 0], [-559.07, 1157.74, -552.02, 1169.42, 0.15, 5.3, 0, 1, 2, 2, [[-559.07, 1157.74, -552.02, 1169.42, 0.77, 3.67], [-559.07, 1157.74, -552.02, 1169.42, 0.15, 5.3]], 0], [-559.07, 1253.67, -552.02, 1265.69, 0.15, 8.2, 2, 1, 2, 2, [[-559.07, 1253.67, -552.02, 1265.69, 0.77, 6.57], [-559.07, 1253.67, -552.02, 1265.69, 0.15, 8.2]], 0], [-559.05, 1054.14, -552.04, 1065.22, 0.15, 5.29, 2, 1, 2, 2, [[-559.05, 1054.14, -552.04, 1065.22, 0.77, 3.67], [-559.05, 1054.14, -552.04, 1065.22, 0.15, 5.29]], 0], [-558.97, 1454.3, -552.12, 1465.06, 0.14, 5.25, 0, 1, 2, 2, [[-558.97, 1454.3, -552.12, 1465.06, 0.77, 3.67], [-558.97, 1454.3, -552.12, 1465.06, 0.14, 5.25]], 0], [-558.96, 1214.88, -552.13, 1225.76, 0.14, 8.15, 2, 1, 2, 2, [[-558.96, 1214.88, -552.13, 1225.76, 0.77, 6.57], [-558.96, 1214.88, -552.13, 1225.76, 0.14, 8.15]], 0], [-555.11, 982.75, -549.11, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 995.15, -549.11, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1078.85, -549.11, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1091.25, -549.11, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1182.75, -549.11, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1195.15, -549.11, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1280.85, -549.11, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1293.25, -549.11, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1478.85, -549.11, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555.11, 1491.25, -549.11, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-555, 654.55, -539, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-555, 702.55, -539, 705.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-555, 750.55, -539, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-546.09, 1053.6, -537.99, 1065.76, 0.17, 5.54, 0, 1, 2, 2, [[-546.09, 1053.6, -537.99, 1065.76, 0.77, 3.67], [-546.09, 1053.6, -537.99, 1065.76, 0.17, 5.54]], 0], [-546.04, 1510.25, -538.05, 1522.59, 0.17, 8.42, 0, 1, 2, 2, [[-546.04, 1510.25, -538.05, 1522.59, 0.77, 6.57], [-546.04, 1510.25, -538.05, 1522.59, 0.17, 8.42]], 0], [-546.02, 1314.19, -538.06, 1326.65, 0.17, 8.41, 2, 1, 2, 2, [[-546.02, 1314.19, -538.06, 1326.65, 0.77, 6.57], [-546.02, 1314.19, -538.06, 1326.65, 0.17, 8.41]], 0], [-545.94, 1453.61, -538.14, 1465.75, 0.16, 8.37, 0, 1, 2, 2, [[-545.94, 1453.61, -538.14, 1465.75, 0.77, 6.57], [-545.94, 1453.61, -538.14, 1465.75, 0.16, 8.37]], 0], [-545.92, 1213.94, -538.16, 1226.7, 0.16, 8.36, 2, 1, 2, 2, [[-545.92, 1213.94, -538.16, 1226.7, 0.77, 6.57], [-545.92, 1213.94, -538.16, 1226.7, 0.16, 8.36]], 0], [-545.75, 1110.89, -538.34, 1121.95, 0.16, 8.28, 0, 1, 2, 2, [[-545.75, 1110.89, -538.34, 1121.95, 0.77, 6.57], [-545.75, 1110.89, -538.34, 1121.95, 0.16, 8.28]], 0], [-545.74, 1157.44, -538.35, 1169.72, 0.16, 8.28, 0, 1, 2, 2, [[-545.74, 1157.44, -538.35, 1169.72, 0.77, 6.57], [-545.74, 1157.44, -538.35, 1169.72, 0.16, 8.28]], 0], [-545.6, 958.12, -538.49, 969.04, 0.15, 8.21, 0, 1, 2, 2, [[-545.6, 958.12, -538.49, 969.04, 0.77, 6.57], [-545.6, 958.12, -538.49, 969.04, 0.15, 8.21]], 0], [-545.53, 1254.23, -538.55, 1265.13, 0.15, 5.28, 0, 1, 2, 2, [[-545.53, 1254.23, -538.55, 1265.13, 0.77, 3.67], [-545.53, 1254.23, -538.55, 1265.13, 0.15, 5.28]], 0], [-545.49, 1014.89, -538.59, 1025.75, 0.14, 8.16, 0, 1, 2, 2, [[-545.49, 1014.89, -538.59, 1025.75, 0.77, 6.57], [-545.49, 1014.89, -538.59, 1025.75, 0.14, 8.16]], 0], [-541.61, 982.75, -535.61, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 995.15, -535.61, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1078.85, -535.61, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1091.25, -535.61, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1182.75, -535.61, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1195.15, -535.61, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1280.85, -535.61, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1293.25, -535.61, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1478.85, -535.61, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-541.61, 1491.25, -535.61, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-536, 726.55, -520, 729.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-536, 750.55, -520, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-532.58, 957.49, -524.49, 969.67, 0.17, 5.54, 0, 1, 2, 2, [[-532.58, 957.49, -524.49, 969.67, 0.77, 3.67], [-532.58, 957.49, -524.49, 969.67, 0.17, 5.54]], 0], [-532.56, 1214.54, -524.52, 1226.1, 0.17, 8.43, 0, 1, 2, 2, [[-532.56, 1214.54, -524.52, 1226.1, 0.77, 6.57], [-532.56, 1214.54, -524.52, 1226.1, 0.17, 8.43]], 0], [-532.29, 1254.23, -524.78, 1265.13, 0.16, 8.31, 0, 1, 2, 2, [[-532.29, 1254.23, -524.78, 1265.13, 0.77, 6.57], [-532.29, 1254.23, -524.78, 1265.13, 0.16, 8.31]], 0], [-532.25, 1014.11, -524.83, 1026.53, 0.16, 5.38, 0, 1, 2, 2, [[-532.25, 1014.11, -524.83, 1026.53, 0.77, 3.67], [-532.25, 1014.11, -524.83, 1026.53, 0.16, 5.38]], 0], [-532.25, 1314.54, -524.82, 1326.3, 0.16, 8.29, 2, 1, 2, 2, [[-532.25, 1314.54, -524.82, 1326.3, 0.77, 6.57], [-532.25, 1314.54, -524.82, 1326.3, 0.16, 8.29]], 0], [-532.2, 1054.35, -524.87, 1065.01, 0.15, 8.26, 0, 1, 2, 2, [[-532.2, 1054.35, -524.87, 1065.01, 0.77, 6.57], [-532.2, 1054.35, -524.87, 1065.01, 0.15, 8.26]], 0], [-532.2, 1453.18, -524.87, 1466.18, 0.15, 8.26, 2, 1, 2, 2, [[-532.2, 1453.18, -524.87, 1466.18, 0.77, 6.57], [-532.2, 1453.18, -524.87, 1466.18, 0.15, 8.26]], 0], [-532.04, 1157.79, -525.04, 1169.37, 0.15, 5.29, 2, 1, 2, 2, [[-532.04, 1157.79, -525.04, 1169.37, 0.77, 3.67], [-532.04, 1157.79, -525.04, 1169.37, 0.15, 5.29]], 0], [-531.99, 1510.85, -525.09, 1521.99, 0.14, 8.16, 2, 1, 2, 2, [[-531.99, 1510.85, -525.09, 1521.99, 0.77, 6.57], [-531.99, 1510.85, -525.09, 1521.99, 0.14, 8.16]], 0], [-531.97, 1110.29, -525.1, 1122.55, 0.14, 5.26, 2, 1, 2, 2, [[-531.97, 1110.29, -525.1, 1122.55, 0.77, 3.67], [-531.97, 1110.29, -525.1, 1122.55, 0.14, 5.26]], 0], [-528.11, 982.75, -522.11, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 995.15, -522.11, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1078.85, -522.11, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1091.25, -522.11, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1182.75, -522.11, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1195.15, -522.11, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1280.85, -522.11, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1293.25, -522.11, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1478.85, -522.11, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-528.11, 1491.25, -522.11, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-523.74, -15, -516, 35, 0, 5.64, 4, 1, 9, 2, 0, 0], [-519.06, 1253.54, -511.01, 1265.82, 0.17, 8.43, 2, 1, 2, 2, [[-519.06, 1253.54, -511.01, 1265.82, 0.77, 6.57], [-519.06, 1253.54, -511.01, 1265.82, 0.17, 8.43]], 0], [-519.04, 1214.01, -511.03, 1226.63, 0.17, 8.42, 2, 1, 2, 2, [[-519.04, 1214.01, -511.03, 1226.63, 0.77, 6.57], [-519.04, 1214.01, -511.03, 1226.63, 0.17, 8.42]], 0], [-519.04, 1314.57, -511.02, 1326.27, 0.17, 8.42, 0, 1, 2, 2, [[-519.04, 1314.57, -511.02, 1326.27, 0.77, 6.57], [-519.04, 1314.57, -511.02, 1326.27, 0.17, 8.42]], 0], [-519.03, 1053.51, -511.03, 1065.85, 0.17, 5.52, 0, 1, 2, 2, [[-519.03, 1053.51, -511.03, 1065.85, 0.77, 3.67], [-519.03, 1053.51, -511.03, 1065.85, 0.17, 5.52]], 0], [-518.95, 1510.53, -511.12, 1522.31, 0.16, 8.38, 0, 1, 2, 2, [[-518.95, 1510.53, -511.12, 1522.31, 0.77, 6.57], [-518.95, 1510.53, -511.12, 1522.31, 0.16, 8.38]], 0], [-518.72, 1014.64, -511.35, 1026, 0.15, 8.27, 2, 1, 2, 2, [[-518.72, 1014.64, -511.35, 1026, 0.77, 6.57], [-518.72, 1014.64, -511.35, 1026, 0.15, 8.27]], 0], [-518.67, 958.02, -511.39, 969.14, 0.15, 8.25, 2, 1, 2, 2, [[-518.67, 958.02, -511.39, 969.14, 0.77, 6.57], [-518.67, 958.02, -511.39, 969.14, 0.15, 8.25]], 0], [-518.62, 1453.6, -511.44, 1465.76, 0.15, 8.23, 0, 1, 2, 2, [[-518.62, 1453.6, -511.44, 1465.76, 0.77, 6.57], [-518.62, 1453.6, -511.44, 1465.76, 0.15, 8.23]], 0], [-518.46, 1110.84, -511.6, 1122, 0.14, 8.15, 0, 1, 2, 2, [[-518.46, 1110.84, -511.6, 1122, 0.77, 6.57], [-518.46, 1110.84, -511.6, 1122, 0.14, 8.15]], 0], [-518.44, 1157.09, -511.62, 1170.07, 0.14, 5.24, 2, 1, 2, 2, [[-518.44, 1157.09, -511.62, 1170.07, 0.77, 3.67], [-518.44, 1157.09, -511.62, 1170.07, 0.14, 5.24]], 0], [-517, 654.55, -501, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-517, 678.55, -501, 681.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-517, 750.55, -501, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-514.6, 982.75, -508.6, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 995.15, -508.6, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1078.85, -508.6, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1091.25, -508.6, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1182.75, -508.6, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1195.15, -508.6, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1280.85, -508.6, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1293.25, -508.6, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1478.85, -508.6, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-514.6, 1491.25, -508.6, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-498, 702.55, -482, 705.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-498, 726.55, -482, 729.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-490.89, 1454.33, -483.04, 1465.03, 0.16, 5.48, 0, 1, 2, 2, [[-490.89, 1454.33, -483.04, 1465.03, 0.77, 3.67], [-490.89, 1454.33, -483.04, 1465.03, 0.16, 5.48]], 0], [-490.87, 1254.2, -483.06, 1265.16, 0.16, 8.37, 0, 1, 2, 2, [[-490.87, 1254.2, -483.06, 1265.16, 0.77, 6.57], [-490.87, 1254.2, -483.06, 1265.16, 0.16, 8.37]], 0], [-490.84, 1014.86, -483.1, 1025.78, 0.16, 8.36, 0, 1, 2, 2, [[-490.84, 1014.86, -483.1, 1025.78, 0.77, 6.57], [-490.84, 1014.86, -483.1, 1025.78, 0.16, 8.36]], 0], [-490.77, 1510.29, -483.16, 1522.55, 0.16, 8.33, 0, 1, 2, 2, [[-490.77, 1510.29, -483.16, 1522.55, 0.77, 6.57], [-490.77, 1510.29, -483.16, 1522.55, 0.16, 8.33]], 0], [-490.74, 1158.21, -483.19, 1168.95, 0.16, 8.31, 0, 1, 2, 2, [[-490.74, 1158.21, -483.19, 1168.95, 0.77, 6.57], [-490.74, 1158.21, -483.19, 1168.95, 0.16, 8.31]], 0], [-490.68, 957.43, -483.26, 969.73, 0.16, 8.28, 0, 1, 2, 2, [[-490.68, 957.43, -483.26, 969.73, 0.77, 6.57], [-490.68, 957.43, -483.26, 969.73, 0.16, 8.28]], 0], [-490.68, 1413.88, -483.26, 1426.76, 0.16, 5.38, 0, 1, 2, 2, [[-490.68, 1413.88, -483.26, 1426.76, 0.77, 3.67], [-490.68, 1413.88, -483.26, 1426.76, 0.16, 5.38]], 0], [-490.58, 1213.94, -483.36, 1226.7, 0.15, 8.24, 2, 1, 2, 2, [[-490.58, 1213.94, -483.36, 1226.7, 0.77, 6.57], [-490.58, 1213.94, -483.36, 1226.7, 0.15, 8.24]], 0], [-490.45, 1315.13, -483.49, 1325.71, 0.15, 5.28, 0, 1, 2, 2, [[-490.45, 1315.13, -483.49, 1325.71, 0.77, 3.67], [-490.45, 1315.13, -483.49, 1325.71, 0.15, 5.28]], 0], [-490.44, 1353.1, -483.5, 1366.06, 0.15, 8.17, 0, 1, 2, 2, [[-490.44, 1353.1, -483.5, 1366.06, 0.77, 6.57], [-490.44, 1353.1, -483.5, 1366.06, 0.15, 8.17]], 0], [-486.54, 982.75, -480.54, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 995.15, -480.54, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1182.75, -480.54, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1195.15, -480.54, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1280.85, -480.54, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1293.25, -480.54, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1380.75, -480.54, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1393.15, -480.54, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1478.85, -480.54, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-486.54, 1491.25, -480.54, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-479, 654.55, -463, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-479, 678.55, -463, 681.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-477.47, 1254.37, -469.45, 1264.99, 0.17, 8.42, 2, 1, 2, 2, [[-477.47, 1254.37, -469.45, 1264.99, 0.77, 6.57], [-477.47, 1254.37, -469.45, 1264.99, 0.17, 8.42]], 0], [-477.3, 1157.26, -469.62, 1169.9, 0.16, 8.34, 2, 1, 2, 2, [[-477.3, 1157.26, -469.62, 1169.9, 0.77, 6.57], [-477.3, 1157.26, -469.62, 1169.9, 0.16, 8.34]], 0], [-477.26, 1213.85, -469.66, 1226.79, 0.16, 5.43, 0, 1, 2, 2, [[-477.26, 1213.85, -469.66, 1226.79, 0.77, 3.67], [-477.26, 1213.85, -469.66, 1226.79, 0.16, 5.43]], 0], [-477.25, 1314.23, -469.67, 1326.61, 0.16, 8.32, 0, 1, 2, 2, [[-477.25, 1314.23, -469.67, 1326.61, 0.77, 6.57], [-477.25, 1314.23, -469.67, 1326.61, 0.16, 8.32]], 0], [-477.12, 1510.61, -469.8, 1522.23, 0.15, 8.26, 2, 1, 2, 2, [[-477.12, 1510.61, -469.8, 1522.23, 0.77, 6.57], [-477.12, 1510.61, -469.8, 1522.23, 0.15, 8.26]], 0], [-477.02, 957.17, -469.91, 969.99, 0.15, 5.31, 0, 1, 2, 2, [[-477.02, 957.17, -469.91, 969.99, 0.77, 3.67], [-477.02, 957.17, -469.91, 969.99, 0.15, 5.31]], 0], [-477.01, 1414.46, -469.92, 1426.18, 0.15, 5.31, 0, 1, 2, 2, [[-477.01, 1414.46, -469.92, 1426.18, 0.77, 3.67], [-477.01, 1414.46, -469.92, 1426.18, 0.15, 5.31]], 0], [-477.01, 1453.21, -469.91, 1466.15, 0.15, 8.21, 0, 1, 2, 2, [[-477.01, 1453.21, -469.91, 1466.15, 0.77, 6.57], [-477.01, 1453.21, -469.91, 1466.15, 0.15, 8.21]], 0], [-476.93, 1353.19, -469.99, 1365.97, 0.15, 5.27, 0, 1, 2, 2, [[-476.93, 1353.19, -469.99, 1365.97, 0.77, 3.67], [-476.93, 1353.19, -469.99, 1365.97, 0.15, 5.27]], 0], [-476.9, 1014.66, -470.03, 1025.98, 0.14, 8.16, 2, 1, 2, 2, [[-476.9, 1014.66, -470.03, 1025.98, 0.77, 6.57], [-476.9, 1014.66, -470.03, 1025.98, 0.14, 8.16]], 0], [-473.03, 982.75, -467.03, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 995.15, -467.03, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1182.75, -467.03, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1195.15, -467.03, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1280.85, -467.03, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1293.25, -467.03, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1380.75, -467.03, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1393.15, -467.03, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1478.85, -467.03, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-473.03, 1491.25, -467.03, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-464.05, 1253.65, -455.87, 1265.71, 0.17, 5.56, 0, 1, 2, 2, [[-464.05, 1253.65, -455.87, 1265.71, 0.77, 3.67], [-464.05, 1253.65, -455.87, 1265.71, 0.17, 5.56]], 0], [-464.03, 1214.75, -455.89, 1225.89, 0.17, 8.45, 0, 1, 2, 2, [[-464.03, 1214.75, -455.89, 1225.89, 0.77, 6.57], [-464.03, 1214.75, -455.89, 1225.89, 0.17, 8.45]], 0], [-464, 1157.84, -455.92, 1169.32, 0.17, 5.54, 2, 1, 2, 2, [[-464, 1157.84, -455.92, 1169.32, 0.77, 3.67], [-464, 1157.84, -455.92, 1169.32, 0.17, 5.54]], 0], [-463.99, 1354.04, -455.93, 1365.12, 0.17, 8.43, 0, 1, 2, 2, [[-463.99, 1354.04, -455.93, 1365.12, 0.77, 6.57], [-463.99, 1354.04, -455.93, 1365.12, 0.17, 8.43]], 0], [-463.99, 1510.53, -455.93, 1522.31, 0.17, 8.43, 0, 1, 2, 2, [[-463.99, 1510.53, -455.93, 1522.31, 0.77, 6.57], [-463.99, 1510.53, -455.93, 1522.31, 0.17, 8.43]], 0], [-463.93, 1414.52, -455.98, 1426.12, 0.17, 5.51, 2, 1, 2, 2, [[-463.93, 1414.52, -455.98, 1426.12, 0.77, 3.67], [-463.93, 1414.52, -455.98, 1426.12, 0.17, 5.51]], 0], [-463.89, 1315.09, -456.03, 1325.75, 0.17, 5.49, 0, 1, 2, 2, [[-463.89, 1315.09, -456.03, 1325.75, 0.77, 3.67], [-463.89, 1315.09, -456.03, 1325.75, 0.17, 5.49]], 0], [-463.89, 1453.51, -456.03, 1465.85, 0.17, 5.49, 0, 1, 2, 2, [[-463.89, 1453.51, -456.03, 1465.85, 0.77, 3.67], [-463.89, 1453.51, -456.03, 1465.85, 0.17, 5.49]], 0], [-463.81, 957.79, -456.1, 969.37, 0.16, 8.35, 2, 1, 2, 2, [[-463.81, 957.79, -456.1, 969.37, 0.77, 6.57], [-463.81, 957.79, -456.1, 969.37, 0.16, 8.35]], 0], [-463.58, 1013.88, -456.34, 1026.76, 0.15, 8.24, 0, 1, 2, 2, [[-463.58, 1013.88, -456.34, 1026.76, 0.77, 6.57], [-463.58, 1013.88, -456.34, 1026.76, 0.15, 8.24]], 0], [-460, 678.55, -444, 681.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-460, 702.55, -444, 705.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-460, 726.55, -444, 729.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-460, 750.55, -444, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-459.53, 982.75, -453.53, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 995.15, -453.53, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1182.75, -453.53, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1195.15, -453.53, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1280.85, -453.53, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1293.25, -453.53, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1380.75, -453.53, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1393.15, -453.53, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1478.85, -453.53, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-459.53, 1491.25, -453.53, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-454.74, -290, -447, -234, 0, 5.64, 4, 1, 10, 2, 0, 0], [-450.54, 1254.25, -442.36, 1265.11, 0.17, 8.46, 2, 1, 2, 2, [[-450.54, 1254.25, -442.36, 1265.11, 0.77, 6.57], [-450.54, 1254.25, -442.36, 1265.11, 0.17, 8.46]], 0], [-450.52, 1314.17, -442.39, 1326.67, 0.17, 8.45, 0, 1, 2, 2, [[-450.52, 1314.17, -442.39, 1326.67, 0.77, 6.57], [-450.52, 1314.17, -442.39, 1326.67, 0.17, 8.45]], 0], [-450.5, 1014.7, -442.41, 1025.94, 0.17, 8.44, 0, 1, 2, 2, [[-450.5, 1014.7, -442.41, 1025.94, 0.77, 6.57], [-450.5, 1014.7, -442.41, 1025.94, 0.17, 8.44]], 0], [-450.43, 1214, -442.48, 1226.64, 0.17, 8.41, 0, 1, 2, 2, [[-450.43, 1214, -442.48, 1226.64, 0.77, 6.57], [-450.43, 1214, -442.48, 1226.64, 0.17, 8.41]], 0], [-450.42, 958.19, -442.49, 968.97, 0.17, 8.4, 0, 1, 2, 2, [[-450.42, 958.19, -442.49, 968.97, 0.77, 6.57], [-450.42, 958.19, -442.49, 968.97, 0.17, 8.4]], 0], [-450.37, 1158.2, -442.54, 1168.96, 0.16, 8.38, 0, 1, 2, 2, [[-450.37, 1158.2, -442.54, 1168.96, 0.77, 6.57], [-450.37, 1158.2, -442.54, 1168.96, 0.16, 8.38]], 0], [-450.35, 1510.14, -442.56, 1522.7, 0.16, 8.37, 0, 1, 2, 2, [[-450.35, 1510.14, -442.56, 1522.7, 0.77, 6.57], [-450.35, 1510.14, -442.56, 1522.7, 0.16, 8.37]], 0], [-450.01, 1454.26, -442.9, 1465.1, 0.15, 5.31, 0, 1, 2, 2, [[-450.01, 1454.26, -442.9, 1465.1, 0.77, 3.67], [-450.01, 1454.26, -442.9, 1465.1, 0.15, 5.31]], 0], [-449.99, 1414.99, -442.92, 1425.65, 0.15, 5.3, 0, 1, 2, 2, [[-449.99, 1414.99, -442.92, 1425.65, 0.77, 3.67], [-449.99, 1414.99, -442.92, 1425.65, 0.15, 5.3]], 0], [-449.88, 1353.47, -443.03, 1365.69, 0.14, 8.15, 0, 1, 2, 2, [[-449.88, 1353.47, -443.03, 1365.69, 0.77, 6.57], [-449.88, 1353.47, -443.03, 1365.69, 0.14, 8.15]], 0], [-446.02, 982.75, -440.02, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 995.15, -440.02, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1182.75, -440.02, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1195.15, -440.02, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1280.85, -440.02, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1293.25, -440.02, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1380.75, -440.02, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1393.15, -440.02, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1478.85, -440.02, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-446.02, 1491.25, -440.02, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-441, 654.55, -425, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-441, 678.55, -425, 681.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-441, 726.55, -425, 729.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-441, 750.55, -425, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-437.01, 1354.21, -428.89, 1364.95, 0.17, 8.45, 2, 1, 2, 2, [[-437.01, 1354.21, -428.89, 1364.95, 0.77, 6.57], [-437.01, 1354.21, -428.89, 1364.95, 0.17, 8.45]], 0], [-436.64, 1253.28, -429.26, 1266.08, 0.16, 5.38, 0, 1, 2, 2, [[-436.64, 1253.28, -429.26, 1266.08, 0.77, 3.67], [-436.64, 1253.28, -429.26, 1266.08, 0.16, 5.38]], 0], [-436.62, 1414.71, -429.28, 1425.93, 0.15, 8.27, 2, 1, 2, 2, [[-436.62, 1414.71, -429.28, 1425.93, 0.77, 6.57], [-436.62, 1414.71, -429.28, 1425.93, 0.15, 8.27]], 0], [-436.59, 1511.05, -429.31, 1521.79, 0.15, 8.25, 0, 1, 2, 2, [[-436.59, 1511.05, -429.31, 1521.79, 0.77, 6.57], [-436.59, 1511.05, -429.31, 1521.79, 0.15, 8.25]], 0], [-436.53, 1453.42, -429.37, 1465.94, 0.15, 8.22, 0, 1, 2, 2, [[-436.53, 1453.42, -429.37, 1465.94, 0.77, 6.57], [-436.53, 1453.42, -429.37, 1465.94, 0.15, 8.22]], 0], [-436.43, 957.47, -429.47, 969.69, 0.15, 5.28, 0, 1, 2, 2, [[-436.43, 957.47, -429.47, 969.69, 0.77, 3.67], [-436.43, 957.47, -429.47, 969.69, 0.15, 5.28]], 0], [-436.41, 1014.44, -429.49, 1026.2, 0.15, 8.17, 2, 1, 2, 2, [[-436.41, 1014.44, -429.49, 1026.2, 0.77, 6.57], [-436.41, 1014.44, -429.49, 1026.2, 0.15, 8.17]], 0], [-436.4, 1157.72, -429.5, 1169.44, 0.15, 8.17, 0, 1, 2, 2, [[-436.4, 1157.72, -429.5, 1169.44, 0.77, 6.57], [-436.4, 1157.72, -429.5, 1169.44, 0.15, 8.17]], 0], [-436.38, 1215.01, -429.52, 1225.63, 0.14, 8.15, 0, 1, 2, 2, [[-436.38, 1215.01, -429.52, 1225.63, 0.77, 6.57], [-436.38, 1215.01, -429.52, 1225.63, 0.14, 8.15]], 0], [-436.38, 1314.92, -429.52, 1325.92, 0.14, 8.15, 2, 1, 2, 2, [[-436.38, 1314.92, -429.52, 1325.92, 0.77, 6.57], [-436.38, 1314.92, -429.52, 1325.92, 0.14, 8.15]], 0], [-432.52, 982.75, -426.52, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 995.15, -426.52, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1182.75, -426.52, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1195.15, -426.52, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1280.85, -426.52, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1293.25, -426.52, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1380.75, -426.52, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1393.15, -426.52, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1478.85, -426.52, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-432.52, 1491.25, -426.52, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-423.53, 1157.18, -415.36, 1169.98, 0.17, 5.56, 2, 1, 2, 2, [[-423.53, 1157.18, -415.36, 1169.98, 0.77, 3.67], [-423.53, 1157.18, -415.36, 1169.98, 0.17, 5.56]], 0], [-423.5, 1413.85, -415.39, 1426.79, 0.17, 8.45, 0, 1, 2, 2, [[-423.5, 1413.85, -415.39, 1426.79, 0.77, 6.57], [-423.5, 1413.85, -415.39, 1426.79, 0.17, 8.45]], 0], [-423.5, 1511.15, -415.4, 1521.69, 0.17, 8.44, 2, 1, 2, 2, [[-423.5, 1511.15, -415.4, 1521.69, 0.77, 6.57], [-423.5, 1511.15, -415.4, 1521.69, 0.17, 8.44]], 0], [-423.44, 1353.56, -415.46, 1365.6, 0.17, 8.41, 0, 1, 2, 2, [[-423.44, 1353.56, -415.46, 1365.6, 0.77, 6.57], [-423.44, 1353.56, -415.46, 1365.6, 0.17, 8.41]], 0], [-423.43, 1453.96, -415.46, 1465.4, 0.17, 8.41, 2, 1, 2, 2, [[-423.43, 1453.96, -415.46, 1465.4, 0.77, 6.57], [-423.43, 1453.96, -415.46, 1465.4, 0.17, 8.41]], 0], [-423.41, 957.17, -415.48, 969.99, 0.17, 8.4, 0, 1, 2, 2, [[-423.41, 957.17, -415.48, 969.99, 0.77, 6.57], [-423.41, 957.17, -415.48, 969.99, 0.17, 8.4]], 0], [-423.38, 1014.25, -415.51, 1026.39, 0.17, 8.39, 0, 1, 2, 2, [[-423.38, 1014.25, -415.51, 1026.39, 0.77, 6.57], [-423.38, 1014.25, -415.51, 1026.39, 0.17, 8.39]], 0], [-423.31, 1254.11, -415.58, 1265.25, 0.16, 8.36, 0, 1, 2, 2, [[-423.31, 1254.11, -415.58, 1265.25, 0.77, 6.57], [-423.31, 1254.11, -415.58, 1265.25, 0.16, 8.36]], 0], [-423.2, 1314.16, -415.69, 1326.68, 0.16, 8.3, 2, 1, 2, 2, [[-423.2, 1314.16, -415.69, 1326.68, 0.77, 6.57], [-423.2, 1314.16, -415.69, 1326.68, 0.16, 8.3]], 0], [-423.05, 1214.32, -415.84, 1226.32, 0.15, 8.24, 2, 1, 2, 2, [[-423.05, 1214.32, -415.84, 1226.32, 0.77, 6.57], [-423.05, 1214.32, -415.84, 1226.32, 0.15, 8.24]], 0], [-422, 678.55, -406, 681.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-422, 702.55, -406, 705.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-422, 726.55, -406, 729.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-422, 750.55, -406, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-419.01, 982.75, -413.01, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 995.15, -413.01, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1182.75, -413.01, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1195.15, -413.01, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1280.85, -413.01, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1293.25, -413.01, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1380.75, -413.01, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1393.15, -413.01, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1478.85, -413.01, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-419.01, 1491.25, -413.01, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-410.04, 1314.3, -401.84, 1326.54, 0.17, 8.46, 2, 1, 2, 2, [[-410.04, 1314.3, -401.84, 1326.54, 0.77, 6.57], [-410.04, 1314.3, -401.84, 1326.54, 0.17, 8.46]], 0], [-409.96, 1453.28, -401.92, 1466.08, 0.17, 5.53, 0, 1, 2, 2, [[-409.96, 1453.28, -401.92, 1466.08, 0.77, 3.67], [-409.96, 1453.28, -401.92, 1466.08, 0.17, 5.53]], 0], [-409.84, 1253.99, -402.04, 1265.37, 0.16, 5.47, 0, 1, 2, 2, [[-409.84, 1253.99, -402.04, 1265.37, 0.77, 3.67], [-409.84, 1253.99, -402.04, 1265.37, 0.16, 5.47]], 0], [-409.75, 1213.95, -402.13, 1226.69, 0.16, 8.33, 0, 1, 2, 2, [[-409.75, 1213.95, -402.13, 1226.69, 0.77, 6.57], [-409.75, 1213.95, -402.13, 1226.69, 0.16, 8.33]], 0], [-409.65, 1014.49, -402.24, 1026.15, 0.16, 8.28, 0, 1, 2, 2, [[-409.65, 1014.49, -402.24, 1026.15, 0.77, 6.57], [-409.65, 1014.49, -402.24, 1026.15, 0.16, 8.28]], 0], [-409.57, 1414.06, -402.31, 1426.58, 0.15, 5.35, 2, 1, 2, 2, [[-409.57, 1414.06, -402.31, 1426.58, 0.77, 3.67], [-409.57, 1414.06, -402.31, 1426.58, 0.15, 5.35]], 0], [-409.55, 958.23, -402.33, 968.93, 0.15, 8.24, 0, 1, 2, 2, [[-409.55, 958.23, -402.33, 968.93, 0.77, 6.57], [-409.55, 958.23, -402.33, 968.93, 0.15, 8.24]], 0], [-409.52, 1354.11, -402.36, 1365.05, 0.15, 8.22, 0, 1, 2, 2, [[-409.52, 1354.11, -402.36, 1365.05, 0.77, 6.57], [-409.52, 1354.11, -402.36, 1365.05, 0.15, 8.22]], 0], [-409.4, 1157.48, -402.48, 1169.68, 0.15, 5.27, 0, 1, 2, 2, [[-409.4, 1157.48, -402.48, 1169.68, 0.77, 3.67], [-409.4, 1157.48, -402.48, 1169.68, 0.15, 5.27]], 0], [-409.34, 1511.13, -402.54, 1521.71, 0.14, 8.14, 0, 1, 2, 2, [[-409.34, 1511.13, -402.54, 1521.71, 0.77, 6.57], [-409.34, 1511.13, -402.54, 1521.71, 0.14, 8.14]], 0], [-405.51, 982.75, -399.51, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 995.15, -399.51, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1182.75, -399.51, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1195.15, -399.51, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1280.85, -399.51, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1293.25, -399.51, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1380.75, -399.51, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1393.15, -399.51, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1478.85, -399.51, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-405.51, 1491.25, -399.51, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-403, 654.55, -387, 657.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-403, 750.55, -387, 753.45, 0.3, 4.1, 4, 3, 1, 1, 0, 0], [-397.3, 163.5, -394.7, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-396.47, 1354.23, -388.41, 1364.93, 0.17, 5.53, 0, 1, 2, 2, [[-396.47, 1354.23, -388.41, 1364.93, 0.77, 3.67], [-396.47, 1354.23, -388.41, 1364.93, 0.17, 5.53]], 0], [-396.41, 957.08, -388.47, 970.08, 0.17, 8.4, 0, 1, 2, 2, [[-396.41, 957.08, -388.47, 970.08, 0.77, 6.57], [-396.41, 957.08, -388.47, 970.08, 0.17, 8.4]], 0], [-396.32, 1013.97, -388.55, 1026.67, 0.16, 8.36, 2, 1, 2, 2, [[-396.32, 1013.97, -388.55, 1026.67, 0.77, 6.57], [-396.32, 1013.97, -388.55, 1026.67, 0.16, 8.36]], 0], [-396.18, 1254.09, -388.69, 1265.27, 0.16, 8.3, 2, 1, 2, 2, [[-396.18, 1254.09, -388.69, 1265.27, 0.77, 6.57], [-396.18, 1254.09, -388.69, 1265.27, 0.16, 8.3]], 0], [-396.17, 1413.93, -388.7, 1426.71, 0.16, 8.3, 2, 1, 2, 2, [[-396.17, 1413.93, -388.7, 1426.71, 0.77, 6.57], [-396.17, 1413.93, -388.7, 1426.71, 0.16, 8.3]], 0], [-396.16, 1214.23, -388.71, 1226.41, 0.16, 8.29, 0, 1, 2, 2, [[-396.16, 1214.23, -388.71, 1226.41, 0.77, 6.57], [-396.16, 1214.23, -388.71, 1226.41, 0.16, 8.29]], 0], [-396.12, 1315.14, -388.76, 1325.7, 0.15, 8.27, 0, 1, 2, 2, [[-396.12, 1315.14, -388.76, 1325.7, 0.77, 6.57], [-396.12, 1315.14, -388.76, 1325.7, 0.15, 8.27]], 0], [-396.1, 1511, -388.77, 1521.84, 0.15, 8.26, 0, 1, 2, 2, [[-396.1, 1511, -388.77, 1521.84, 0.77, 6.57], [-396.1, 1511, -388.77, 1521.84, 0.15, 8.26]], 0], [-395.91, 1158.2, -388.97, 1168.96, 0.15, 8.17, 2, 1, 2, 2, [[-395.91, 1158.2, -388.97, 1168.96, 0.77, 6.57], [-395.91, 1158.2, -388.97, 1168.96, 0.15, 8.17]], 0], [-395.88, 1453.87, -388.99, 1465.49, 0.14, 8.16, 0, 1, 2, 2, [[-395.88, 1453.87, -388.99, 1465.49, 0.77, 6.57], [-395.88, 1453.87, -388.99, 1465.49, 0.14, 8.16]], 0], [-392.01, 982.75, -386.01, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 995.15, -386.01, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1182.75, -386.01, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1195.15, -386.01, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1280.85, -386.01, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1293.25, -386.01, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1380.75, -386.01, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1393.15, -386.01, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1478.85, -386.01, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-392.01, 1491.25, -386.01, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-385.8, 163.5, -383.2, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-383.01, 1510.23, -374.86, 1522.61, 0.17, 8.45, 2, 1, 2, 2, [[-383.01, 1510.23, -374.86, 1522.61, 0.77, 6.57], [-383.01, 1510.23, -374.86, 1522.61, 0.17, 8.45]], 0], [-382.96, 1014.29, -374.9, 1026.35, 0.17, 8.43, 0, 1, 2, 2, [[-382.96, 1014.29, -374.9, 1026.35, 0.77, 6.57], [-382.96, 1014.29, -374.9, 1026.35, 0.17, 8.43]], 0], [-382.94, 1157.08, -374.92, 1170.08, 0.17, 5.52, 2, 1, 2, 2, [[-382.94, 1157.08, -374.92, 1170.08, 0.77, 3.67], [-382.94, 1157.08, -374.92, 1170.08, 0.17, 5.52]], 0], [-382.94, 1253.51, -374.92, 1265.85, 0.17, 8.42, 2, 1, 2, 2, [[-382.94, 1253.51, -374.92, 1265.85, 0.77, 6.57], [-382.94, 1253.51, -374.92, 1265.85, 0.17, 8.42]], 0], [-382.84, 1454.23, -375.02, 1465.13, 0.16, 8.38, 0, 1, 2, 2, [[-382.84, 1454.23, -375.02, 1465.13, 0.77, 6.57], [-382.84, 1454.23, -375.02, 1465.13, 0.16, 8.38]], 0], [-382.69, 957.18, -375.17, 969.98, 0.16, 8.31, 0, 1, 2, 2, [[-382.69, 957.18, -375.17, 969.98, 0.77, 6.57], [-382.69, 957.18, -375.17, 969.98, 0.16, 8.31]], 0], [-382.65, 1354.15, -375.21, 1365.01, 0.16, 8.29, 0, 1, 2, 2, [[-382.65, 1354.15, -375.21, 1365.01, 0.77, 6.57], [-382.65, 1354.15, -375.21, 1365.01, 0.16, 8.29]], 0], [-382.51, 1314.74, -375.35, 1326.1, 0.15, 5.32, 0, 1, 2, 2, [[-382.51, 1314.74, -375.35, 1326.1, 0.77, 3.67], [-382.51, 1314.74, -375.35, 1326.1, 0.15, 5.32]], 0], [-382.47, 1414.92, -375.39, 1425.72, 0.15, 8.21, 0, 1, 2, 2, [[-382.47, 1414.92, -375.39, 1425.72, 0.77, 6.57], [-382.47, 1414.92, -375.39, 1425.72, 0.15, 8.21]], 0], [-382.42, 1214.56, -375.45, 1226.08, 0.15, 5.28, 0, 1, 2, 2, [[-382.42, 1214.56, -375.45, 1226.08, 0.77, 3.67], [-382.42, 1214.56, -375.45, 1226.08, 0.15, 5.28]], 0], [-378.5, 982.75, -372.5, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 995.15, -372.5, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1182.75, -372.5, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1195.15, -372.5, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1280.85, -372.5, 1286.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1293.25, -372.5, 1299.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1380.75, -372.5, 1386.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1393.15, -372.5, 1399.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1478.85, -372.5, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-378.5, 1491.25, -372.5, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-374.3, 163.5, -371.7, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-362.8, 163.5, -360.2, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-351.3, 163.5, -348.7, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-347.04, 1053.23, -339.01, 1066.13, 0.17, 8.42, 0, 1, 2, 2, [[-347.04, 1053.23, -339.01, 1066.13, 0.77, 6.57], [-347.04, 1053.23, -339.01, 1066.13, 0.17, 8.42]], 0], [-346.92, 1215.03, -339.13, 1225.61, 0.16, 8.37, 0, 1, 2, 2, [[-346.92, 1215.03, -339.13, 1225.61, 0.77, 6.57], [-346.92, 1215.03, -339.13, 1225.61, 0.16, 8.37]], 0], [-346.89, 1510.71, -339.16, 1522.13, 0.16, 8.35, 2, 1, 2, 2, [[-346.89, 1510.71, -339.16, 1522.13, 0.77, 6.57], [-346.89, 1510.71, -339.16, 1522.13, 0.16, 8.35]], 0], [-346.87, 1110.3, -339.18, 1122.54, 0.16, 5.45, 0, 1, 2, 2, [[-346.87, 1110.3, -339.18, 1122.54, 0.77, 3.67], [-346.87, 1110.3, -339.18, 1122.54, 0.16, 5.45]], 0], [-346.77, 1453.18, -339.28, 1466.18, 0.16, 5.4, 0, 1, 2, 2, [[-346.77, 1453.18, -339.28, 1466.18, 0.77, 3.67], [-346.77, 1453.18, -339.28, 1466.18, 0.16, 5.4]], 0], [-346.76, 1157.52, -339.29, 1169.64, 0.16, 8.3, 2, 1, 2, 2, [[-346.76, 1157.52, -339.29, 1169.64, 0.77, 6.57], [-346.76, 1157.52, -339.29, 1169.64, 0.16, 8.3]], 0], [-346.04, 1557.26, -338.79, 1569.9, 0.15, 8.25, 2, 1, 2, 2, [[-346.04, 1557.26, -338.79, 1569.9, 0.77, 6.57], [-346.04, 1557.26, -338.79, 1569.9, 0.15, 8.25]], 0], [-345.95, 1611.87, -338.89, 1623.57, 0.15, 8.2, 2, 1, 2, 2, [[-345.95, 1611.87, -338.89, 1623.57, 0.77, 6.57], [-345.95, 1611.87, -338.89, 1623.57, 0.15, 8.2]], 0], [-342.87, 994.26, -329.97, 1001.23, 0.15, 8.18, 2, 2, 1, 2, [[-342.87, 994.26, -329.97, 1001.23, 0.77, 6.57], [-342.87, 994.26, -329.97, 1001.23, 0.15, 8.18]], 0], [-342.86, 1406.71, -329.98, 1413.96, 0.15, 8.24, 0, 2, 1, 2, [[-342.86, 1406.71, -329.98, 1413.96, 0.77, 6.57], [-342.86, 1406.71, -329.98, 1413.96, 0.15, 8.24]], 0], [-342.85, 980.13, -329.99, 988.18, 0.17, 8.43, 0, 2, 1, 2, [[-342.85, 980.13, -329.99, 988.18, 0.77, 6.57], [-342.85, 980.13, -329.99, 988.18, 0.17, 8.43]], 0], [-342.84, 1377.81, -330, 1385.84, 0.17, 5.53, 0, 2, 1, 2, [[-342.84, 1377.81, -330, 1385.84, 0.77, 3.67], [-342.84, 1377.81, -330, 1385.84, 0.17, 5.53]], 0], [-342.83, 1306.73, -330.01, 1314.14, 0.16, 8.28, 0, 2, 1, 2, [[-342.83, 1306.73, -330.01, 1314.14, 0.77, 6.57], [-342.83, 1306.73, -330.01, 1314.14, 0.16, 8.28]], 0], [-342.8, 953.43, -330.04, 960.52, 0.15, 5.31, 2, 2, 1, 2, [[-342.8, 953.43, -330.04, 960.52, 0.77, 3.67], [-342.8, 953.43, -330.04, 960.52, 0.15, 5.31]], 0], [-342.73, 1292.69, -330.11, 1299.67, 0.15, 8.18, 0, 2, 1, 2, [[-342.73, 1292.69, -330.11, 1299.67, 0.77, 6.57], [-342.73, 1292.69, -330.11, 1299.67, 0.15, 8.18]], 0], [-342.58, 1078.85, -336.58, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-342.58, 1091.25, -336.58, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-342.58, 1182.75, -336.58, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-342.58, 1195.15, -336.58, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-342.58, 1478.85, -336.58, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-342.58, 1491.25, -336.58, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-342.49, 1263.96, -330.35, 1271.37, 0.16, 8.28, 2, 2, 1, 2, [[-342.49, 1263.96, -330.35, 1271.37, 0.77, 6.57], [-342.49, 1263.96, -330.35, 1271.37, 0.16, 8.28]], 0], [-342.39, 1392.39, -330.45, 1399.76, 0.15, 8.27, 0, 2, 1, 2, [[-342.39, 1392.39, -330.45, 1399.76, 0.77, 6.57], [-342.39, 1392.39, -330.45, 1399.76, 0.15, 8.27]], 0], [-342.24, 1007.59, -330.6, 1015.08, 0.16, 8.3, 0, 2, 1, 2, [[-342.24, 1007.59, -330.6, 1015.08, 0.77, 6.57], [-342.24, 1007.59, -330.6, 1015.08, 0.16, 8.3]], 0], [-342.17, 1420.57, -330.67, 1428.61, 0.17, 5.53, 0, 2, 1, 2, [[-342.17, 1420.57, -330.67, 1428.61, 0.77, 3.67], [-342.17, 1420.57, -330.67, 1428.61, 0.17, 5.53]], 0], [-342.11, 966.49, -330.73, 974.64, 0.17, 8.45, 0, 2, 1, 2, [[-342.11, 966.49, -330.73, 974.64, 0.77, 6.57], [-342.11, 966.49, -330.73, 974.64, 0.17, 8.45]], 0], [-342.04, 1020.87, -330.8, 1028.98, 0.17, 5.54, 2, 2, 1, 2, [[-342.04, 1020.87, -330.8, 1028.98, 0.77, 3.67], [-342.04, 1020.87, -330.8, 1028.98, 0.17, 5.54]], 0], [-341.96, 1278.42, -330.88, 1285.42, 0.15, 5.29, 0, 2, 1, 2, [[-341.96, 1278.42, -330.88, 1285.42, 0.77, 3.67], [-341.96, 1278.42, -330.88, 1285.42, 0.15, 5.29]], 0], [-341.93, 1321.06, -330.91, 1328.33, 0.15, 8.25, 2, 2, 1, 2, [[-341.93, 1321.06, -330.91, 1328.33, 0.77, 6.57], [-341.93, 1321.06, -330.91, 1328.33, 0.15, 8.25]], 0], [-341.81, 1349.54, -331.03, 1357.08, 0.16, 5.41, 2, 2, 1, 2, [[-341.81, 1349.54, -331.03, 1357.08, 0.77, 3.67], [-341.81, 1349.54, -331.03, 1357.08, 0.16, 5.41]], 0], [-341.8, 1249.88, -331.04, 1256.94, 0.15, 5.3, 0, 2, 1, 2, [[-341.8, 1249.88, -331.04, 1256.94, 0.77, 3.67], [-341.8, 1249.88, -331.04, 1256.94, 0.15, 5.3]], 0], [-341.75, 1581.45, -335.75, 1587.45, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-341.75, 1593.85, -335.75, 1599.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-341.73, 1363.87, -331.11, 1371.26, 0.16, 5.38, 2, 2, 1, 2, [[-341.73, 1363.87, -331.11, 1371.26, 0.77, 3.67], [-341.73, 1363.87, -331.11, 1371.26, 0.16, 5.38]], 0], [-339.87, 667.32, -185.98, 722.26, 0.17, 10, 4, 12, 10, 3, 0, 0], [-339.87, 761.52, -257.56, 786.62, 0.17, 11, 4, 12, 5, 3, 0, 0], [-339.8, 163.5, -337.2, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-333.41, 1453.57, -325.46, 1465.79, 0.17, 8.41, 0, 1, 2, 2, [[-333.41, 1453.57, -325.46, 1465.79, 0.77, 6.57], [-333.41, 1453.57, -325.46, 1465.79, 0.17, 8.41]], 0], [-333.28, 1053.57, -325.59, 1065.79, 0.16, 8.34, 0, 1, 2, 2, [[-333.28, 1053.57, -325.59, 1065.79, 0.77, 6.57], [-333.28, 1053.57, -325.59, 1065.79, 0.16, 8.34]], 0], [-333.17, 1510.32, -325.7, 1522.52, 0.16, 8.29, 0, 1, 2, 2, [[-333.17, 1510.32, -325.7, 1522.52, 0.77, 6.57], [-333.17, 1510.32, -325.7, 1522.52, 0.16, 8.29]], 0], [-333.03, 1110.26, -325.84, 1122.58, 0.15, 8.23, 2, 1, 2, 2, [[-333.03, 1110.26, -325.84, 1122.58, 0.77, 6.57], [-333.03, 1110.26, -325.84, 1122.58, 0.15, 8.23]], 0], [-332.96, 1157.22, -325.91, 1169.94, 0.15, 8.2, 0, 1, 2, 2, [[-332.96, 1157.22, -325.91, 1169.94, 0.77, 6.57], [-332.96, 1157.22, -325.91, 1169.94, 0.15, 8.2]], 0], [-332.96, 1214.4, -325.91, 1226.24, 0.15, 8.2, 0, 1, 2, 2, [[-332.96, 1214.4, -325.91, 1226.24, 0.77, 6.57], [-332.96, 1214.4, -325.91, 1226.24, 0.15, 8.2]], 0], [-331.48, 1611.92, -323.75, 1623.52, 0.16, 8.36, 0, 1, 2, 2, [[-331.48, 1611.92, -323.75, 1623.52, 0.77, 6.57], [-331.48, 1611.92, -323.75, 1623.52, 0.16, 8.36]], 0], [-331.39, 1558.2, -323.84, 1568.96, 0.16, 8.31, 0, 1, 2, 2, [[-331.39, 1558.2, -323.84, 1568.96, 0.77, 6.57], [-331.39, 1558.2, -323.84, 1568.96, 0.16, 8.31]], 0], [-328.99, 1078.85, -322.99, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-328.99, 1091.25, -322.99, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-328.99, 1182.75, -322.99, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-328.99, 1195.15, -322.99, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-328.99, 1478.85, -322.99, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-328.99, 1491.25, -322.99, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-328.3, 163.5, -325.7, 179.5, 0, 4, 4, 1, 3, 1, 0, 0], [-326.95, 1581.45, -320.95, 1587.45, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-326.95, 1593.85, -320.95, 1599.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-319.71, 1110.92, -311.98, 1121.92, 0.16, 5.46, 2, 1, 2, 2, [[-319.71, 1110.92, -311.98, 1121.92, 0.77, 3.67], [-319.71, 1110.92, -311.98, 1121.92, 0.16, 5.46]], 0], [-319.65, 1511.16, -312.04, 1521.68, 0.16, 8.33, 2, 1, 2, 2, [[-319.65, 1511.16, -312.04, 1521.68, 0.77, 6.57], [-319.65, 1511.16, -312.04, 1521.68, 0.16, 8.33]], 0], [-319.55, 1053.65, -312.14, 1065.71, 0.16, 8.28, 0, 1, 2, 2, [[-319.55, 1053.65, -312.14, 1065.71, 0.77, 6.57], [-319.55, 1053.65, -312.14, 1065.71, 0.16, 8.28]], 0], [-319.48, 1214.1, -312.21, 1226.54, 0.15, 8.25, 2, 1, 2, 2, [[-319.48, 1214.1, -312.21, 1226.54, 0.77, 6.57], [-319.48, 1214.1, -312.21, 1226.54, 0.15, 8.25]], 0], [-319.34, 1157.43, -312.35, 1169.73, 0.15, 5.29, 0, 1, 2, 2, [[-319.34, 1157.43, -312.35, 1169.73, 0.77, 3.67], [-319.34, 1157.43, -312.35, 1169.73, 0.15, 5.29]], 0], [-319.34, 1453.73, -312.35, 1465.63, 0.15, 8.18, 0, 1, 2, 2, [[-319.34, 1453.73, -312.35, 1465.63, 0.77, 6.57], [-319.34, 1453.73, -312.35, 1465.63, 0.15, 8.18]], 0], [-317.25, 957.42, -311.25, 963.42, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 971.01, -311.25, 977.01, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 984.6, -311.25, 990.6, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 998.19, -311.25, 1004.19, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1011.78, -311.25, 1017.78, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1025.37, -311.25, 1031.37, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1253.97, -311.25, 1259.97, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1268.23, -311.25, 1274.23, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1282.49, -311.25, 1288.49, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1296.74, -311.25, 1302.74, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1311, -311.25, 1317, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1325.26, -311.25, 1331.26, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1353.87, -311.25, 1359.87, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1368.13, -311.25, 1374.13, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1382.39, -311.25, 1388.39, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1396.64, -311.25, 1402.64, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1410.9, -311.25, 1416.9, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-317.25, 1425.16, -311.25, 1431.16, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-316.51, 1558.29, -309.11, 1568.87, 0.16, 8.28, 0, 1, 2, 2, [[-316.51, 1558.29, -309.11, 1568.87, 0.77, 6.57], [-316.51, 1558.29, -309.11, 1568.87, 0.16, 8.28]], 0], [-316.48, 1612.07, -309.14, 1623.37, 0.15, 8.26, 0, 1, 2, 2, [[-316.48, 1612.07, -309.14, 1623.37, 0.77, 6.57], [-316.48, 1612.07, -309.14, 1623.37, 0.15, 8.26]], 0], [-315.4, 1078.85, -309.4, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-315.4, 1091.25, -309.4, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-315.4, 1182.75, -309.4, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-315.4, 1195.15, -309.4, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-315.4, 1478.85, -309.4, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-315.4, 1491.25, -309.4, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-312.15, 1581.45, -306.15, 1587.45, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-312.15, 1593.85, -306.15, 1599.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-312, 131.5, -60, 146.5, 0.02, 21, 3, 12, 3, 6, [[-312, 131.5, -60, 146.5, 0.02, 5], [-308, 134.5, -64, 145.5, 5.2, 9.2], [-127.5, 134, -112.5, 146, 9.4, 21]], 0], [-306.35, 1454.17, -298.16, 1465.19, 0.17, 8.46, 0, 1, 2, 2, [[-306.35, 1454.17, -298.16, 1465.19, 0.77, 6.57], [-306.35, 1454.17, -298.16, 1465.19, 0.17, 8.46]], 0], [-306.27, 1157.57, -298.24, 1169.59, 0.17, 5.53, 0, 1, 2, 2, [[-306.27, 1157.57, -298.24, 1169.59, 0.77, 3.67], [-306.27, 1157.57, -298.24, 1169.59, 0.17, 5.53]], 0], [-306.02, 1110.65, -298.49, 1122.19, 0.16, 8.31, 0, 1, 2, 2, [[-306.02, 1110.65, -298.49, 1122.19, 0.77, 6.57], [-306.02, 1110.65, -298.49, 1122.19, 0.16, 8.31]], 0], [-305.71, 1053.45, -298.8, 1065.91, 0.14, 8.16, 0, 1, 2, 2, [[-305.71, 1053.45, -298.8, 1065.91, 0.77, 6.57], [-305.71, 1053.45, -298.8, 1065.91, 0.14, 8.16]], 0], [-305.69, 1214.58, -298.82, 1226.06, 0.14, 8.16, 2, 1, 2, 2, [[-305.69, 1214.58, -298.82, 1226.06, 0.77, 6.57], [-305.69, 1214.58, -298.82, 1226.06, 0.14, 8.16]], 0], [-305.69, 1510.98, -298.82, 1521.86, 0.14, 8.16, 0, 1, 2, 2, [[-305.69, 1510.98, -298.82, 1521.86, 0.77, 6.57], [-305.69, 1510.98, -298.82, 1521.86, 0.14, 8.16]], 0], [-304.85, 957.42, -298.85, 963.42, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 971.01, -298.85, 977.01, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 984.6, -298.85, 990.6, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 998.19, -298.85, 1004.19, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1011.78, -298.85, 1017.78, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1025.37, -298.85, 1031.37, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1253.97, -298.85, 1259.97, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1268.23, -298.85, 1274.23, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1282.49, -298.85, 1288.49, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1296.74, -298.85, 1302.74, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1311, -298.85, 1317, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1325.26, -298.85, 1331.26, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1353.87, -298.85, 1359.87, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1368.13, -298.85, 1374.13, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1382.39, -298.85, 1388.39, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1396.64, -298.85, 1402.64, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1410.9, -298.85, 1416.9, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-304.85, 1425.16, -298.85, 1431.16, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.81, 1078.85, -295.81, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.81, 1091.25, -295.81, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.81, 1182.75, -295.81, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.81, 1195.15, -295.81, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.81, 1478.85, -295.81, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.81, 1491.25, -295.81, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-301.8, 1557.66, -294.22, 1569.5, 0.16, 5.42, 2, 1, 2, 2, [[-301.8, 1557.66, -294.22, 1569.5, 0.77, 3.67], [-301.8, 1557.66, -294.22, 1569.5, 0.16, 5.42]], 0], [-301.66, 1612.35, -294.36, 1623.09, 0.15, 8.26, 0, 1, 2, 2, [[-301.66, 1612.35, -294.36, 1623.09, 0.77, 6.57], [-301.66, 1612.35, -294.36, 1623.09, 0.15, 8.26]], 0], [-297.34, 1581.45, -291.34, 1587.45, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-297.34, 1593.85, -291.34, 1599.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-292.64, 1454.36, -284.69, 1465, 0.17, 8.41, 0, 1, 2, 2, [[-292.64, 1454.36, -284.69, 1465, 0.77, 6.57], [-292.64, 1454.36, -284.69, 1465, 0.17, 8.41]], 0], [-292.54, 1053.36, -284.79, 1066, 0.16, 8.36, 2, 1, 2, 2, [[-292.54, 1053.36, -284.79, 1066, 0.77, 6.57], [-292.54, 1053.36, -284.79, 1066, 0.16, 8.36]], 0], [-292.36, 1110.45, -284.97, 1122.39, 0.16, 5.38, 0, 1, 2, 2, [[-292.36, 1110.45, -284.97, 1122.39, 0.77, 3.67], [-292.36, 1110.45, -284.97, 1122.39, 0.16, 5.38]], 0], [-292.3, 1510.93, -285.03, 1521.91, 0.15, 8.25, 0, 1, 2, 2, [[-292.3, 1510.93, -285.03, 1521.91, 0.77, 6.57], [-292.3, 1510.93, -285.03, 1521.91, 0.15, 8.25]], 0], [-292.14, 1158.23, -285.19, 1168.93, 0.15, 8.17, 0, 1, 2, 2, [[-292.14, 1158.23, -285.19, 1168.93, 0.77, 6.57], [-292.14, 1158.23, -285.19, 1168.93, 0.15, 8.17]], 0], [-292.07, 1214.78, -285.26, 1225.86, 0.14, 8.14, 2, 1, 2, 2, [[-292.07, 1214.78, -285.26, 1225.86, 0.77, 6.57], [-292.07, 1214.78, -285.26, 1225.86, 0.14, 8.14]], 0], [-288.22, 1078.85, -282.22, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-288.22, 1091.25, -282.22, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-288.22, 1182.75, -282.22, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-288.22, 1195.15, -282.22, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-288.22, 1478.85, -282.22, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-288.22, 1491.25, -282.22, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-287.04, 1611.44, -279.37, 1624, 0.16, 8.34, 2, 1, 2, 2, [[-287.04, 1611.44, -279.37, 1624, 0.77, 6.57], [-287.04, 1611.44, -279.37, 1624, 0.16, 8.34]], 0], [-286.69, 1557.45, -279.72, 1569.71, 0.15, 8.18, 2, 1, 2, 2, [[-286.69, 1557.45, -279.72, 1569.71, 0.77, 6.57], [-286.69, 1557.45, -279.72, 1569.71, 0.15, 8.18]], 0], [-286.17, 1349.27, -273.19, 1357.34, 0.17, 8.43, 2, 2, 1, 2, [[-286.17, 1349.27, -273.19, 1357.34, 0.77, 6.57], [-286.17, 1349.27, -273.19, 1357.34, 0.17, 8.43]], 0], [-286.16, 1363.48, -273.2, 1371.65, 0.17, 5.56, 2, 2, 1, 2, [[-286.16, 1363.48, -273.2, 1371.65, 0.77, 3.67], [-286.16, 1363.48, -273.2, 1371.65, 0.17, 5.56]], 0], [-286.05, 1420.68, -273.31, 1428.51, 0.16, 8.38, 2, 2, 1, 2, [[-286.05, 1420.68, -273.31, 1428.51, 0.77, 6.57], [-286.05, 1420.68, -273.31, 1428.51, 0.16, 8.38]], 0], [-286.01, 1278.41, -273.35, 1285.43, 0.15, 8.19, 0, 2, 1, 2, [[-286.01, 1278.41, -273.35, 1285.43, 0.77, 6.57], [-286.01, 1278.41, -273.35, 1285.43, 0.15, 8.19]], 0], [-285.95, 1021.03, -273.41, 1028.82, 0.16, 5.47, 0, 2, 1, 2, [[-285.95, 1021.03, -273.41, 1028.82, 0.77, 3.67], [-285.95, 1021.03, -273.41, 1028.82, 0.16, 5.47]], 0], [-285.95, 1320.77, -273.41, 1328.61, 0.16, 5.48, 0, 2, 1, 2, [[-285.95, 1320.77, -273.41, 1328.61, 0.77, 3.67], [-285.95, 1320.77, -273.41, 1328.61, 0.16, 5.48]], 0], [-285.88, 1292.57, -273.48, 1299.79, 0.15, 8.24, 0, 2, 1, 2, [[-285.88, 1292.57, -273.48, 1299.79, 0.77, 6.57], [-285.88, 1292.57, -273.48, 1299.79, 0.15, 8.24]], 0], [-285.86, 1406.65, -273.5, 1414.02, 0.15, 5.37, 0, 2, 1, 2, [[-285.86, 1406.65, -273.5, 1414.02, 0.77, 3.67], [-285.86, 1406.65, -273.5, 1414.02, 0.15, 5.37]], 0], [-285.67, 1264.1, -273.69, 1271.23, 0.15, 5.32, 0, 2, 1, 2, [[-285.67, 1264.1, -273.69, 1271.23, 0.77, 3.67], [-285.67, 1264.1, -273.69, 1271.23, 0.15, 5.32]], 0], [-285.63, 1007.67, -273.73, 1015, 0.15, 8.26, 0, 2, 1, 2, [[-285.63, 1007.67, -273.73, 1015, 0.77, 6.57], [-285.63, 1007.67, -273.73, 1015, 0.15, 8.26]], 0], [-285.5, 1392.58, -273.86, 1399.58, 0.15, 5.29, 0, 2, 1, 2, [[-285.5, 1392.58, -273.86, 1399.58, 0.77, 3.67], [-285.5, 1392.58, -273.86, 1399.58, 0.15, 5.29]], 0], [-285.48, 1378.39, -273.88, 1385.25, 0.14, 5.25, 2, 2, 1, 2, [[-285.48, 1378.39, -273.88, 1385.25, 0.77, 3.67], [-285.48, 1378.39, -273.88, 1385.25, 0.14, 5.25]], 0], [-285.4, 1249.46, -273.96, 1257.36, 0.17, 8.4, 2, 2, 1, 2, [[-285.4, 1249.46, -273.96, 1257.36, 0.77, 6.57], [-285.4, 1249.46, -273.96, 1257.36, 0.17, 8.4]], 0], [-285.39, 966.78, -273.97, 974.35, 0.16, 8.32, 0, 2, 1, 2, [[-285.39, 966.78, -273.97, 974.35, 0.77, 6.57], [-285.39, 966.78, -273.97, 974.35, 0.16, 8.32]], 0], [-285.38, 994.21, -273.98, 1001.28, 0.15, 5.3, 0, 2, 1, 2, [[-285.38, 994.21, -273.98, 1001.28, 0.77, 3.67], [-285.38, 994.21, -273.98, 1001.28, 0.15, 5.3]], 0], [-285.33, 1306.67, -274.03, 1314.2, 0.16, 5.41, 0, 2, 1, 2, [[-285.33, 1306.67, -274.03, 1314.2, 0.77, 3.67], [-285.33, 1306.67, -274.03, 1314.2, 0.16, 5.41]], 0], [-285.1, 953.16, -274.26, 960.79, 0.16, 8.33, 2, 2, 1, 2, [[-285.1, 953.16, -274.26, 960.79, 0.77, 6.57], [-285.1, 953.16, -274.26, 960.79, 0.16, 8.33]], 0], [-285.08, 980.67, -274.28, 987.64, 0.15, 8.18, 0, 2, 1, 2, [[-285.08, 980.67, -274.28, 987.64, 0.77, 6.57], [-285.08, 980.67, -274.28, 987.64, 0.15, 8.18]], 0], [-282.54, 1581.45, -276.54, 1587.45, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-282.54, 1593.85, -276.54, 1599.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-279.02, 1109.95, -271.13, 1122.89, 0.17, 8.39, 0, 1, 2, 2, [[-279.02, 1109.95, -271.13, 1122.89, 0.77, 6.57], [-279.02, 1109.95, -271.13, 1122.89, 0.17, 8.39]], 0], [-279, 1510.81, -271.15, 1522.03, 0.16, 8.38, 0, 1, 2, 2, [[-279, 1510.81, -271.15, 1522.03, 0.77, 6.57], [-279, 1510.81, -271.15, 1522.03, 0.16, 8.38]], 0], [-278.95, 1454.43, -271.2, 1464.93, 0.16, 8.36, 0, 1, 2, 2, [[-278.95, 1454.43, -271.2, 1464.93, 0.77, 6.57], [-278.95, 1454.43, -271.2, 1464.93, 0.16, 8.36]], 0], [-278.83, 1158.24, -271.32, 1168.92, 0.16, 5.41, 2, 1, 2, 2, [[-278.83, 1158.24, -271.32, 1168.92, 0.77, 3.67], [-278.83, 1158.24, -271.32, 1168.92, 0.16, 5.41]], 0], [-278.79, 1054.4, -271.36, 1064.96, 0.16, 8.29, 0, 1, 2, 2, [[-278.79, 1054.4, -271.36, 1064.96, 0.77, 6.57], [-278.79, 1054.4, -271.36, 1064.96, 0.16, 8.29]], 0], [-278.53, 1215.07, -271.62, 1225.57, 0.14, 8.16, 0, 1, 2, 2, [[-278.53, 1215.07, -271.62, 1225.57, 0.77, 6.57], [-278.53, 1215.07, -271.62, 1225.57, 0.14, 8.16]], 0], [-274.63, 1078.85, -268.63, 1084.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-274.63, 1091.25, -268.63, 1097.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-274.63, 1182.75, -268.63, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-274.63, 1195.15, -268.63, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-274.63, 1478.85, -268.63, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-274.63, 1491.25, -268.63, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-274, 71.1, -156, 84, 0, 8.4, 2, 12, 2, 2, 0, 0], [-272.45, 1558.15, -264.35, 1569.01, 0.17, 8.44, 0, 1, 2, 2, [[-272.45, 1558.15, -264.35, 1569.01, 0.77, 6.57], [-272.45, 1558.15, -264.35, 1569.01, 0.17, 8.44]], 0], [-271.9, 1611.64, -264.9, 1623.8, 0.15, 8.19, 2, 1, 2, 2, [[-271.9, 1611.64, -264.9, 1623.8, 0.77, 6.57], [-271.9, 1611.64, -264.9, 1623.8, 0.15, 8.19]], 0], [-267.74, 1581.45, -261.74, 1587.45, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-267.74, 1593.85, -261.74, 1599.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-255.49, 1570.13, -223.05, 1611.17, 1.17, 10.77, 2, 6, 7, 3, 0, 0], [-250.84, 1157.87, -242.8, 1169.29, 0.17, 8.43, 2, 1, 2, 2, [[-250.84, 1157.87, -242.8, 1169.29, 0.77, 6.57], [-250.84, 1157.87, -242.8, 1169.29, 0.17, 8.43]], 0], [-250.84, 1454.4, -242.8, 1464.96, 0.17, 8.43, 0, 1, 2, 2, [[-250.84, 1454.4, -242.8, 1464.96, 0.77, 6.57], [-250.84, 1454.4, -242.8, 1464.96, 0.17, 8.43]], 0], [-250.72, 957.34, -242.91, 969.82, 0.16, 5.47, 2, 1, 2, 2, [[-250.72, 957.34, -242.91, 969.82, 0.77, 3.67], [-250.72, 957.34, -242.91, 969.82, 0.16, 5.47]], 0], [-250.69, 1014.76, -242.94, 1025.88, 0.16, 8.36, 0, 1, 2, 2, [[-250.69, 1014.76, -242.94, 1025.88, 0.77, 6.57], [-250.69, 1014.76, -242.94, 1025.88, 0.16, 8.36]], 0], [-250.66, 1214.75, -242.98, 1225.89, 0.16, 8.34, 0, 1, 2, 2, [[-250.66, 1214.75, -242.98, 1225.89, 0.77, 6.57], [-250.66, 1214.75, -242.98, 1225.89, 0.16, 8.34]], 0], [-250.66, 1510.47, -242.98, 1522.37, 0.16, 8.34, 2, 1, 2, 2, [[-250.66, 1510.47, -242.98, 1522.37, 0.77, 6.57], [-250.66, 1510.47, -242.98, 1522.37, 0.16, 8.34]], 0], [-248.58, 1066.85, -218.76, 1109.25, 1.17, 10.77, 2, 5, 8, 3, 0, 0], [-246.74, 1349.49, -233.9, 1357.12, 0.16, 8.33, 0, 2, 1, 2, [[-246.74, 1349.49, -233.9, 1357.12, 0.77, 6.57], [-246.74, 1349.49, -233.9, 1357.12, 0.16, 8.33]], 0], [-246.7, 1363.99, -233.94, 1371.14, 0.15, 8.22, 2, 2, 1, 2, [[-246.7, 1363.99, -233.94, 1371.14, 0.77, 6.57], [-246.7, 1363.99, -233.94, 1371.14, 0.15, 8.22]], 0], [-246.43, 1392.15, -234.21, 1400.01, 0.17, 8.39, 0, 2, 1, 2, [[-246.43, 1392.15, -234.21, 1400.01, 0.77, 6.57], [-246.43, 1392.15, -234.21, 1400.01, 0.17, 8.39]], 0], [-246.33, 982.75, -240.33, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-246.33, 995.15, -240.33, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-246.33, 1182.75, -240.33, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-246.33, 1195.15, -240.33, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-246.33, 1478.85, -240.33, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-246.33, 1491.25, -240.33, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-246.23, 1264.07, -234.41, 1271.26, 0.15, 8.23, 0, 2, 1, 2, [[-246.23, 1264.07, -234.41, 1271.26, 0.77, 6.57], [-246.23, 1264.07, -234.41, 1271.26, 0.15, 8.23]], 0], [-246.22, 1321.21, -234.42, 1328.17, 0.15, 8.18, 2, 2, 1, 2, [[-246.22, 1321.21, -234.42, 1328.17, 0.77, 6.57], [-246.22, 1321.21, -234.42, 1328.17, 0.15, 8.18]], 0], [-246.17, 1377.9, -234.47, 1385.74, 0.16, 8.38, 0, 2, 1, 2, [[-246.17, 1377.9, -234.47, 1385.74, 0.77, 6.57], [-246.17, 1377.9, -234.47, 1385.74, 0.16, 8.38]], 0], [-246.12, 1249.66, -234.52, 1257.16, 0.16, 8.3, 0, 2, 1, 2, [[-246.12, 1249.66, -234.52, 1257.16, 0.77, 6.57], [-246.12, 1249.66, -234.52, 1257.16, 0.16, 8.3]], 0], [-246.03, 1420.53, -234.61, 1428.66, 0.17, 8.45, 2, 2, 1, 2, [[-246.03, 1420.53, -234.61, 1428.66, 0.77, 6.57], [-246.03, 1420.53, -234.61, 1428.66, 0.17, 8.45]], 0], [-245.87, 1278.41, -234.77, 1285.44, 0.15, 8.19, 0, 2, 1, 2, [[-245.87, 1278.41, -234.77, 1285.44, 0.77, 6.57], [-245.87, 1278.41, -234.77, 1285.44, 0.15, 8.19]], 0], [-245.84, 1406.72, -234.8, 1413.95, 0.15, 8.24, 2, 2, 1, 2, [[-245.84, 1406.72, -234.8, 1413.95, 0.77, 6.57], [-245.84, 1406.72, -234.8, 1413.95, 0.15, 8.24]], 0], [-245.7, 1306.52, -234.94, 1314.35, 0.16, 5.48, 2, 2, 1, 2, [[-245.7, 1306.52, -234.94, 1314.35, 0.77, 3.67], [-245.7, 1306.52, -234.94, 1314.35, 0.16, 5.48]], 0], [-245.62, 1292.46, -235.02, 1299.89, 0.16, 8.29, 0, 2, 1, 2, [[-245.62, 1292.46, -235.02, 1299.89, 0.77, 6.57], [-245.62, 1292.46, -235.02, 1299.89, 0.16, 8.29]], 0], [-239.67, 762.87, -178.83, 785.28, 0.17, 8, 4, 11, 4, 2, 0, 0], [-236.87, 1157.49, -229.15, 1169.67, 0.16, 5.46, 0, 1, 2, 2, [[-236.87, 1157.49, -229.15, 1169.67, 0.77, 3.67], [-236.87, 1157.49, -229.15, 1169.67, 0.16, 5.46]], 0], [-236.72, 1014.88, -229.3, 1025.76, 0.16, 8.29, 2, 1, 2, 2, [[-236.72, 1014.88, -229.3, 1025.76, 0.77, 6.57], [-236.72, 1014.88, -229.3, 1025.76, 0.16, 8.29]], 0], [-236.64, 1214.42, -229.38, 1226.22, 0.15, 8.25, 0, 1, 2, 2, [[-236.64, 1214.42, -229.38, 1226.22, 0.77, 6.57], [-236.64, 1214.42, -229.38, 1226.22, 0.15, 8.25]], 0], [-236.61, 1453.31, -229.41, 1466.05, 0.15, 8.23, 0, 1, 2, 2, [[-236.61, 1453.31, -229.41, 1466.05, 0.77, 6.57], [-236.61, 1453.31, -229.41, 1466.05, 0.15, 8.23]], 0], [-236.6, 957.89, -229.42, 969.27, 0.15, 5.33, 0, 1, 2, 2, [[-236.6, 957.89, -229.42, 969.27, 0.77, 3.67], [-236.6, 957.89, -229.42, 969.27, 0.15, 5.33]], 0], [-236.45, 1510.61, -229.57, 1522.23, 0.14, 8.16, 0, 1, 2, 2, [[-236.45, 1510.61, -229.57, 1522.23, 0.77, 6.57], [-236.45, 1510.61, -229.57, 1522.23, 0.14, 8.16]], 0], [-234.5, 186.5, -229.5, 189.5, 0, 2.8, 4, 1, 1, 1, 0, 0], [-232.52, 982.75, -226.52, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-232.52, 995.15, -226.52, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-232.52, 1182.75, -226.52, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-232.52, 1195.15, -226.52, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-232.52, 1478.85, -226.52, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-232.52, 1491.25, -226.52, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-223.2, 1157.76, -215.21, 1169.4, 0.17, 8.42, 0, 1, 2, 2, [[-223.2, 1157.76, -215.21, 1169.4, 0.77, 6.57], [-223.2, 1157.76, -215.21, 1169.4, 0.17, 8.42]], 0], [-223.19, 1214.25, -215.22, 1226.39, 0.17, 5.51, 2, 1, 2, 2, [[-223.19, 1214.25, -215.22, 1226.39, 0.77, 3.67], [-223.19, 1214.25, -215.22, 1226.39, 0.17, 5.51]], 0], [-223.04, 1014.06, -215.36, 1026.58, 0.16, 5.44, 0, 1, 2, 2, [[-223.04, 1014.06, -215.36, 1026.58, 0.77, 3.67], [-223.04, 1014.06, -215.36, 1026.58, 0.16, 5.44]], 0], [-223.02, 1509.97, -215.39, 1522.87, 0.16, 8.33, 0, 1, 2, 2, [[-223.02, 1509.97, -215.39, 1522.87, 0.77, 6.57], [-223.02, 1509.97, -215.39, 1522.87, 0.16, 8.33]], 0], [-222.83, 958.29, -215.58, 968.87, 0.15, 8.24, 0, 1, 2, 2, [[-222.83, 958.29, -215.58, 968.87, 0.77, 6.57], [-222.83, 958.29, -215.58, 968.87, 0.15, 8.24]], 0], [-222.82, 1453.97, -215.58, 1465.39, 0.15, 8.24, 2, 1, 2, 2, [[-222.82, 1453.97, -215.58, 1465.39, 0.77, 6.57], [-222.82, 1453.97, -215.58, 1465.39, 0.15, 8.24]], 0], [-222.5, 186.5, -217.5, 189.5, 0, 2.8, 4, 1, 1, 1, 0, 0], [-220.5, 1253.97, -214.5, 1259.97, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1268.23, -214.5, 1274.23, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1282.49, -214.5, 1288.49, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1296.74, -214.5, 1302.74, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1311, -214.5, 1317, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1325.26, -214.5, 1331.26, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1353.87, -214.5, 1359.87, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1368.13, -214.5, 1374.13, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1382.39, -214.5, 1388.39, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1396.64, -214.5, 1402.64, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1410.9, -214.5, 1416.9, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-220.5, 1425.16, -214.5, 1431.16, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-218.72, 982.75, -212.72, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-218.72, 995.15, -212.72, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-218.72, 1182.75, -212.72, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-218.72, 1195.15, -212.72, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-218.72, 1478.85, -212.72, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-218.72, 1491.25, -212.72, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-209.47, 1213.99, -201.33, 1226.65, 0.17, 8.45, 2, 1, 2, 2, [[-209.47, 1213.99, -201.33, 1226.65, 0.77, 6.57], [-209.47, 1213.99, -201.33, 1226.65, 0.17, 8.45]], 0], [-209.23, 1014.34, -201.56, 1026.3, 0.16, 8.34, 0, 1, 2, 2, [[-209.23, 1014.34, -201.56, 1026.3, 0.77, 6.57], [-209.23, 1014.34, -201.56, 1026.3, 0.16, 8.34]], 0], [-209.22, 1157.44, -201.57, 1169.72, 0.16, 5.44, 0, 1, 2, 2, [[-209.22, 1157.44, -201.57, 1169.72, 0.77, 3.67], [-209.22, 1157.44, -201.57, 1169.72, 0.16, 5.44]], 0], [-209.14, 1454.11, -201.65, 1465.25, 0.16, 8.3, 0, 1, 2, 2, [[-209.14, 1454.11, -201.65, 1465.25, 0.77, 6.57], [-209.14, 1454.11, -201.65, 1465.25, 0.16, 8.3]], 0], [-208.89, 1510.54, -201.9, 1522.3, 0.15, 5.29, 0, 1, 2, 2, [[-208.89, 1510.54, -201.9, 1522.3, 0.77, 3.67], [-208.89, 1510.54, -201.9, 1522.3, 0.15, 5.29]], 0], [-208.83, 957.25, -201.96, 969.91, 0.14, 8.16, 0, 1, 2, 2, [[-208.83, 957.25, -201.96, 969.91, 0.77, 6.57], [-208.83, 957.25, -201.96, 969.91, 0.14, 8.16]], 0], [-208.1, 1253.97, -202.1, 1259.97, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1268.23, -202.1, 1274.23, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1282.49, -202.1, 1288.49, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1296.74, -202.1, 1302.74, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1311, -202.1, 1317, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1325.26, -202.1, 1331.26, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1353.87, -202.1, 1359.87, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1368.13, -202.1, 1374.13, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1382.39, -202.1, 1388.39, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1396.64, -202.1, 1402.64, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1410.9, -202.1, 1416.9, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-208.1, 1425.16, -202.1, 1431.16, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-206.83, 1570.13, -174.39, 1611.17, 1.17, 11.37, 1, 6, 7, 3, 0, 0], [-204.91, 982.75, -198.91, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-204.91, 995.15, -198.91, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-204.91, 1182.75, -198.91, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-204.91, 1195.15, -198.91, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-204.91, 1478.85, -198.91, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-204.91, 1491.25, -198.91, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-203.84, 1066.85, -174.02, 1109.25, 1.17, 11.07, 1, 5, 8, 3, 0, 0], [-195.47, 957.8, -187.71, 969.36, 0.16, 8.36, 2, 1, 2, 2, [[-195.47, 957.8, -187.71, 969.36, 0.77, 6.57], [-195.47, 957.8, -187.71, 969.36, 0.16, 8.36]], 0], [-195.46, 1157.41, -187.72, 1169.75, 0.16, 5.46, 0, 1, 2, 2, [[-195.46, 1157.41, -187.72, 1169.75, 0.77, 3.67], [-195.46, 1157.41, -187.72, 1169.75, 0.16, 5.46]], 0], [-195.46, 1214.14, -187.72, 1226.5, 0.16, 8.36, 0, 1, 2, 2, [[-195.46, 1214.14, -187.72, 1226.5, 0.77, 6.57], [-195.46, 1214.14, -187.72, 1226.5, 0.16, 8.36]], 0], [-195.32, 1014.99, -187.86, 1025.65, 0.16, 5.39, 0, 1, 2, 2, [[-195.32, 1014.99, -187.86, 1025.65, 0.77, 3.67], [-195.32, 1014.99, -187.86, 1025.65, 0.16, 5.39]], 0], [-195.32, 1510.29, -187.86, 1522.55, 0.16, 8.29, 0, 1, 2, 2, [[-195.32, 1510.29, -187.86, 1522.55, 0.77, 6.57], [-195.32, 1510.29, -187.86, 1522.55, 0.16, 8.29]], 0], [-195.15, 1454.31, -188.03, 1465.05, 0.15, 8.21, 0, 1, 2, 2, [[-195.15, 1454.31, -188.03, 1465.05, 0.77, 6.57], [-195.15, 1454.31, -188.03, 1465.05, 0.15, 8.21]], 0], [-191.1, 982.75, -185.1, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-191.1, 995.15, -185.1, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-191.1, 1182.75, -185.1, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-191.1, 1195.15, -185.1, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-191.1, 1478.85, -185.1, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-191.1, 1491.25, -185.1, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-188.76, 1364.1, -175.8, 1371.03, 0.15, 8.17, 0, 2, 1, 2, [[-188.76, 1364.1, -175.8, 1371.03, 0.77, 6.57], [-188.76, 1364.1, -175.8, 1371.03, 0.15, 8.17]], 0], [-188.41, 1278.1, -176.15, 1285.74, 0.16, 8.34, 0, 2, 1, 2, [[-188.41, 1278.1, -176.15, 1285.74, 0.77, 6.57], [-188.41, 1278.1, -176.15, 1285.74, 0.16, 8.34]], 0], [-188.29, 1392.07, -176.27, 1400.09, 0.17, 5.52, 2, 2, 1, 2, [[-188.29, 1392.07, -176.27, 1400.09, 0.77, 3.67], [-188.29, 1392.07, -176.27, 1400.09, 0.17, 5.52]], 0], [-187.89, 1292.75, -176.67, 1299.61, 0.14, 8.16, 2, 2, 1, 2, [[-187.89, 1292.75, -176.67, 1299.61, 0.77, 6.57], [-187.89, 1292.75, -176.67, 1299.61, 0.14, 8.16]], 0], [-187.81, 1378.04, -176.75, 1385.61, 0.16, 8.32, 0, 2, 1, 2, [[-187.81, 1378.04, -176.75, 1385.61, 0.77, 6.57], [-187.81, 1378.04, -176.75, 1385.61, 0.16, 8.32]], 0], [-187.8, 1264.02, -176.76, 1271.31, 0.15, 8.26, 0, 2, 1, 2, [[-187.8, 1264.02, -176.76, 1271.31, 0.77, 6.57], [-187.8, 1264.02, -176.76, 1271.31, 0.15, 8.26]], 0], [-187.72, 1349.63, -176.84, 1356.98, 0.15, 8.27, 0, 2, 1, 2, [[-187.72, 1349.63, -176.84, 1356.98, 0.77, 6.57], [-187.72, 1349.63, -176.84, 1356.98, 0.15, 8.27]], 0], [-187.68, 1249.83, -176.88, 1256.99, 0.15, 8.22, 2, 2, 1, 2, [[-187.68, 1249.83, -176.88, 1256.99, 0.77, 6.57], [-187.68, 1249.83, -176.88, 1256.99, 0.15, 8.22]], 0], [-187.64, 1421.09, -176.92, 1428.09, 0.15, 8.19, 2, 2, 1, 2, [[-187.64, 1421.09, -176.92, 1428.09, 0.77, 6.57], [-187.64, 1421.09, -176.92, 1428.09, 0.15, 8.19]], 0], [-187.63, 1406.42, -176.93, 1414.25, 0.16, 5.48, 0, 2, 1, 2, [[-187.63, 1406.42, -176.93, 1414.25, 0.77, 3.67], [-187.63, 1406.42, -176.93, 1414.25, 0.16, 5.48]], 0], [-187.59, 1306.65, -176.97, 1314.22, 0.16, 8.32, 0, 2, 1, 2, [[-187.59, 1306.65, -176.97, 1314.22, 0.77, 6.57], [-187.59, 1306.65, -176.97, 1314.22, 0.16, 8.32]], 0], [-187.56, 1321.23, -177, 1328.15, 0.15, 8.17, 0, 2, 1, 2, [[-187.56, 1321.23, -177, 1328.15, 0.77, 6.57], [-187.56, 1321.23, -177, 1328.15, 0.15, 8.17]], 0], [-181.77, 1014.97, -173.8, 1025.67, 0.17, 8.41, 0, 1, 2, 2, [[-181.77, 1014.97, -173.8, 1025.67, 0.77, 6.57], [-181.77, 1014.97, -173.8, 1025.67, 0.17, 8.41]], 0], [-181.67, 1214.2, -173.89, 1226.44, 0.16, 8.37, 0, 1, 2, 2, [[-181.67, 1214.2, -173.89, 1226.44, 0.77, 6.57], [-181.67, 1214.2, -173.89, 1226.44, 0.16, 8.37]], 0], [-181.61, 1453.87, -173.96, 1465.49, 0.16, 8.34, 0, 1, 2, 2, [[-181.61, 1453.87, -173.96, 1465.49, 0.77, 6.57], [-181.61, 1453.87, -173.96, 1465.49, 0.16, 8.34]], 0], [-181.36, 957.22, -174.2, 969.94, 0.15, 8.22, 0, 1, 2, 2, [[-181.36, 957.22, -174.2, 969.94, 0.77, 6.57], [-181.36, 957.22, -174.2, 969.94, 0.15, 8.22]], 0], [-181.36, 1157.43, -174.21, 1169.73, 0.15, 8.22, 2, 1, 2, 2, [[-181.36, 1157.43, -174.21, 1169.73, 0.77, 6.57], [-181.36, 1157.43, -174.21, 1169.73, 0.15, 8.22]], 0], [-181.2, 1510.97, -174.37, 1521.87, 0.14, 8.15, 0, 1, 2, 2, [[-181.2, 1510.97, -174.37, 1521.87, 0.77, 6.57], [-181.2, 1510.97, -174.37, 1521.87, 0.14, 8.15]], 0], [-177.3, 982.75, -171.3, 988.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-177.3, 995.15, -171.3, 1001.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-177.3, 1182.75, -171.3, 1188.75, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-177.3, 1195.15, -171.3, 1201.15, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-177.3, 1478.85, -171.3, 1484.85, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-177.3, 1491.25, -171.3, 1497.25, 0.18, 2.9, 0, 1, 1, 1, 0, 0], [-176, 255, -170, 261, 0, 13, 2, 1, 1, 4, 0, 0], [-150.06, 1349.94, -139.75, 1369.65, 1.17, 13.97, 1, 2, 4, 4, 0, 0], [-150.06, 1412.32, -140.15, 1430.06, 0.17, 17.47, 1, 2, 3, 5, [[-150.06, 1412.32, -140.15, 1430.06, 0.17, 4.27], [-150.06, 1412.32, -140.15, 1430.06, 4.27, 17.47]], 0], [-150.06, 1449.94, -138.91, 1468.26, 0.17, 20.27, 2, 2, 3, 6, [[-150.06, 1449.94, -138.91, 1468.26, 0.17, 4.27], [-150.06, 1449.94, -138.91, 1468.26, 4.27, 20.27]], 0], [-150.06, 1509.36, -139.76, 1528.76, 0.17, 17.47, 1, 2, 4, 5, [[-150.06, 1509.36, -139.76, 1528.76, 0.17, 4.27], [-150.06, 1509.36, -139.76, 1528.76, 4.27, 17.47]], 0], [-150.06, 1551.24, -140.33, 1569.42, 0.17, 11.07, 1, 2, 3, 3, [[-150.06, 1551.24, -140.33, 1569.42, 0.17, 4.27], [-150.06, 1551.24, -140.33, 1569.42, 4.27, 11.07]], 0], [-150.06, 1611.69, -136.71, 1630.06, 1.17, 14.37, 1, 2, 3, 4, 0, 0], [-150.02, 1104.33, -114.43, 1128.82, 0.17, 6.2, 1, 6, 4, 2, 0, 0], [-150, 255, -144, 261, 0, 13, 2, 1, 1, 4, 0, 0], [-148, -373.46, -52, -364, 0, 6.56, 4, 12, 2, 2, 0, 0], [-142.96, 1200.98, 21.66, 1232, 0.17, 9, 1, 12, 6, 3, 0, 0], [-141.17, 654.65, -51.7, 718.03, 0.17, 9, 1, 12, 12, 3, 0, 0], [-141.17, 764.21, 12.72, 787.52, 0.17, 10, 4, 12, 4, 3, 0, 0], [-140.21, 1551.24, -128.35, 1570.15, 0.17, 10.87, 1, 2, 3, 3, [[-140.21, 1551.24, -128.35, 1570.15, 0.17, 4.27], [-140.21, 1551.24, -128.35, 1570.15, 4.27, 10.87]], 0], [-140.03, 1412.56, -130.25, 1430.06, 0.17, 17.47, 1, 2, 3, 5, [[-140.03, 1412.56, -130.25, 1430.06, 0.17, 4.27], [-140.03, 1412.56, -130.25, 1430.06, 4.27, 17.47]], 0], [-139.64, 1509.79, -130.69, 1528.76, 0.17, 14.47, 1, 2, 3, 4, [[-139.64, 1509.79, -130.69, 1528.76, 0.17, 4.27], [-139.64, 1509.79, -130.69, 1528.76, 4.27, 14.47]], 0], [-138.79, 1449.94, -126.46, 1468.39, 0.17, 14.47, 1, 2, 3, 4, [[-138.79, 1449.94, -126.46, 1468.39, 0.17, 4.27], [-138.79, 1449.94, -126.46, 1468.39, 4.27, 14.47]], 0], [-136.59, 1611.3, -124.64, 1630.06, 1.17, 18.17, 1, 2, 3, 5, 0, 0], [-130.57, 1509.58, -121.58, 1528.76, 0.17, 10.87, 1, 2, 3, 3, [[-130.57, 1509.58, -121.58, 1528.76, 0.17, 4.27], [-130.57, 1509.58, -121.58, 1528.76, 4.27, 10.87]], 0], [-130.13, 1412.38, -115.55, 1430.06, 1.17, 11.37, 1, 3, 3, 3, 0, 0], [-128.23, 1551.24, -118.52, 1569.53, 1.17, 7.77, 1, 2, 3, 2, 0, 0], [-126.34, 1449.94, -111.56, 1468.23, 1.17, 17.67, 1, 3, 3, 5, 0, 0], [-125.29, 1349.94, -111.74, 1367.62, 1.17, 13.97, 2, 2, 3, 4, 0, 0], [-124.52, 1611.27, -110.73, 1630.06, 1.17, 7.57, 1, 3, 3, 2, 0, 0], [-124, 71.1, -6, 84, 0, 8.4, 2, 12, 2, 2, 0, 0], [-122.5, 186.5, -117.5, 189.5, 0, 2.8, 4, 1, 1, 1, 0, 0], [-121.52, 1510.82, -115.52, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-120.96, 1013.12, -96.96, 1023.12, 0.17, 4.8, 1, 4, 2, 1, 0, 0], [-118.4, 1551.24, -105.57, 1571.09, 1.17, 13.97, 1, 2, 4, 4, 0, 0], [-115.52, 1510.82, -109.52, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-115.43, 1411.27, -103.87, 1430.06, 0.17, 17.07, 1, 2, 3, 5, [[-115.43, 1411.27, -103.87, 1430.06, 0.17, 4.27], [-115.43, 1411.27, -103.87, 1430.06, 4.27, 17.07]], 0], [-114.23, 1104.33, -78.64, 1128.82, 0.17, 6.2, 1, 6, 4, 2, 0, 0], [-111.62, 1349.94, -98.67, 1367.34, 1.17, 7.97, 1, 2, 3, 2, 0, 0], [-111.44, 1449.94, -96.87, 1468.11, 0.17, 13.87, 1, 3, 3, 4, [[-111.44, 1449.94, -96.87, 1468.11, 0.17, 4.27], [-111.44, 1449.94, -96.87, 1468.11, 4.27, 13.87]], 0], [-110.61, 1611.37, -96.16, 1630.06, 0.17, 14.47, 1, 3, 3, 4, [[-110.61, 1611.37, -96.16, 1630.06, 0.17, 4.27], [-110.61, 1611.37, -96.16, 1630.06, 4.27, 14.47]], 0], [-110.5, 186.5, -105.5, 189.5, 0, 2.8, 4, 1, 1, 1, 0, 0], [-109.52, 1510.82, -103.52, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-105.45, 1551.24, -96.54, 1569.33, 1.17, 7.57, 2, 2, 3, 2, 0, 0], [-103.75, 1411.95, -93.53, 1430.06, 0.17, 17.47, 1, 2, 3, 5, [[-103.75, 1411.95, -93.53, 1430.06, 0.17, 4.27], [-103.75, 1411.95, -93.53, 1430.06, 4.27, 17.47]], 0], [-103.52, 1510.82, -97.52, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-98.55, 1349.94, -85.87, 1367.58, 1.17, 13.97, 1, 2, 3, 4, 0, 0], [-98.23, 1278.7, -23.07, 1298.6, 0.17, 7.5, 1, 12, 4, 2, 0, 0], [-97.46, 1510.05, -85.57, 1528.76, 1.17, 10.77, 2, 2, 3, 3, 0, 0], [-96.81, 1449.88, -90.81, 1467.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-96.04, 1612.07, -87.05, 1630.06, 1.17, 13.97, 2, 2, 3, 4, 0, 0], [-93.47, 1412.12, -87.47, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-90.81, 1449.88, -84.81, 1467.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-87.47, 1412.12, -81.47, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-86.93, 1612.89, -74.69, 1630.06, 1.17, 14.37, 1, 2, 3, 4, 0, 0], [-85.75, 1349.94, -75.11, 1369.58, 1.17, 17.17, 2, 2, 4, 5, 0, 0], [-85.45, 1511.05, -72.64, 1528.76, 1.17, 14.37, 1, 2, 3, 4, 0, 0], [-84.81, 1449.88, -78.81, 1467.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-82.21, 1551.24, -71.49, 1568.41, 1.17, 7.77, 1, 2, 3, 2, 0, 0], [-81.47, 1412.12, -75.47, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-78.81, 1449.88, -72.81, 1467.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-78.44, 1104.33, -42.86, 1128.82, 0.17, 8, 1, 6, 4, 2, 0, 0], [-75.47, 1412.12, -69.47, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-75.05, 1349.88, -69.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-74.63, 1612.12, -68.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-72.52, 1511.55, -63.3, 1528.76, 0.17, 17.47, 1, 2, 3, 5, [[-72.52, 1511.55, -63.3, 1528.76, 0.17, 4.27], [-72.52, 1511.55, -63.3, 1528.76, 4.27, 17.47]], 0], [-71.37, 1551.24, -58.02, 1568.64, 1.17, 11.37, 1, 2, 3, 3, 0, 0], [-69.41, 1412.67, -60.17, 1430.06, 1.17, 7.77, 1, 2, 3, 2, 0, 0], [-69.05, 1349.88, -63.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-68.63, 1612.12, -62.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-63.24, 1510.82, -57.24, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-63.05, 1349.88, -57.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-62.63, 1612.12, -56.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-60.05, 1411.9, -45.82, 1430.06, 0.17, 14.47, 1, 3, 3, 4, [[-60.05, 1411.9, -45.82, 1430.06, 0.17, 4.27], [-60.05, 1411.9, -45.82, 1430.06, 4.27, 14.47]], 0], [-57.97, 998.53, 26.14, 1031.19, 0.17, 6, 1, 12, 6, 2, 0, 0], [-57.96, 1551.18, -51.96, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-57.24, 1510.82, -51.24, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-57.05, 1349.88, -51.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-56.63, 1612.12, -50.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-51.96, 1551.18, -45.96, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-51.24, 1510.82, -45.24, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-45.96, 1551.18, -39.96, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-45.7, 1411.61, -32.79, 1430.06, 0.17, 10.67, 1, 2, 3, 3, [[-45.7, 1411.61, -32.79, 1430.06, 0.17, 4.27], [-45.7, 1411.61, -32.79, 1430.06, 4.27, 10.67]], 0], [-45.24, 1510.82, -39.24, 1528.82, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-44.38, 1449.94, -31.16, 1469.7, 0.17, 10.67, 1, 2, 4, 3, [[-44.38, 1449.94, -31.16, 1469.7, 0.17, 4.27], [-44.38, 1449.94, -31.16, 1469.7, 4.27, 10.67]], 0], [-42.66, 1104.33, -7.07, 1128.82, 0.17, 6.2, 1, 6, 4, 2, 0, 0], [-39.96, 1551.18, -33.96, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-39.18, 1509.7, -24.31, 1528.76, 0.17, 14.17, 1, 3, 3, 4, [[-39.18, 1509.7, -24.31, 1528.76, 0.17, 4.27], [-39.18, 1509.7, -24.31, 1528.76, 4.27, 14.17]], 0], [-37.05, 1349.88, -31.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-36.63, 1612.12, -30.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-33.9, 1551.24, -24.02, 1568.39, 0.17, 11.07, 1, 2, 3, 3, [[-33.9, 1551.24, -24.02, 1568.39, 0.17, 4.27], [-33.9, 1551.24, -24.02, 1568.39, 4.27, 11.07]], 0], [-32.67, 1411, -21.08, 1430.06, 1.17, 14.37, 1, 2, 3, 4, 0, 0], [-31.05, 1349.88, -25.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-31.04, 1449.94, -20.27, 1469.41, 1.17, 10.77, 1, 2, 4, 3, 0, 0], [-30.63, 1612.12, -24.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-25.05, 1349.88, -19.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-24.63, 1612.12, -18.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-24.19, 1511.51, -15.23, 1528.76, 0.17, 13.87, 1, 2, 3, 4, [[-24.19, 1511.51, -15.23, 1528.76, 0.17, 4.27], [-24.19, 1511.51, -15.23, 1528.76, 4.27, 13.87]], 0], [-23.9, 1551.24, -14.32, 1569.69, 0.17, 21.27, 1, 2, 3, 6, [[-23.9, 1551.24, -14.32, 1569.69, 0.17, 4.27], [-23.9, 1551.24, -14.32, 1569.69, 4.27, 21.27]], 0], [-21.02, 1412.12, -15.02, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-19.05, 1349.88, -13.05, 1367.88, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-18.63, 1612.12, -12.63, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-17, 162, 1, 178, 0.03, 9, 3, 3, 3, 3, 0, 0], [-15.11, 1509.89, -4.35, 1528.76, 0.17, 14.17, 1, 2, 3, 4, [[-15.11, 1509.89, -4.35, 1528.76, 0.17, 4.27], [-15.11, 1509.89, -4.35, 1528.76, 4.27, 14.17]], 0], [-15.02, 1412.12, -9.02, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-14.2, 1551.24, -0.54, 1569.49, 0.17, 10.67, 1, 2, 3, 3, [[-14.2, 1551.24, -0.54, 1569.49, 0.17, 4.27], [-14.2, 1551.24, -0.54, 1569.49, 4.27, 10.67]], 0], [-12.99, 1349.94, -2.94, 1367.83, 1.17, 7.97, 1, 2, 3, 2, 0, 0], [-12.57, 1610.75, 1.93, 1630.06, 1.17, 14.37, 1, 3, 4, 4, 0, 0], [-11.95, 694.45, -9.15, 697.25, 0, 38, 2, 1, 1, 11, 0, 0], [-9.02, 1412.12, -3.02, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-6.87, 1104.33, 28.72, 1128.82, 0.17, 6.2, 1, 6, 4, 2, 0, 0], [-6.15, 1449.94, 3.34, 1468.2, 0.17, 17.07, 2, 2, 3, 5, [[-6.15, 1449.94, 3.34, 1468.2, 0.17, 4.27], [-6.15, 1449.94, 3.34, 1468.2, 4.27, 17.07]], 0], [-4.23, 1510.74, 9.75, 1528.76, 0.17, 10.87, 1, 3, 3, 3, [[-4.23, 1510.74, 9.75, 1528.76, 0.17, 4.27], [-4.23, 1510.74, 9.75, 1528.76, 4.27, 10.87]], 0], [-3.02, 1412.12, 2.98, 1430.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [-2.82, 1349.94, 10.66, 1368.35, 0.17, 17.87, 1, 2, 3, 5, [[-2.82, 1349.94, 10.66, 1368.35, 0.17, 4.27], [-2.82, 1349.94, 10.66, 1368.35, 4.27, 17.87]], 0], [2.05, 1610.84, 11.03, 1630.06, 0.17, 17.87, 1, 2, 3, 5, [[2.05, 1610.84, 11.03, 1630.06, 0.17, 4.27], [2.05, 1610.84, 11.03, 1630.06, 4.27, 17.87]], 0], [2.37, 694.45, 5.17, 697.25, 0, 38, 2, 1, 1, 11, 0, 0], [3.04, 1412.8, 16.18, 1430.06, 0.17, 13.87, 1, 2, 3, 4, [[3.04, 1412.8, 16.18, 1430.06, 0.17, 4.27], [3.04, 1412.8, 16.18, 1430.06, 4.27, 13.87]], 0], [3.46, 1449.94, 13.9, 1469.08, 1.17, 7.97, 1, 2, 3, 2, 0, 0], [9.87, 1509.92, 21.67, 1528.76, 0.17, 13.87, 1, 2, 3, 4, [[9.87, 1509.92, 21.67, 1528.76, 0.17, 4.27], [9.87, 1509.92, 21.67, 1528.76, 4.27, 13.87]], 0], [10.78, 1349.94, 20.32, 1367.6, 1.17, 7.97, 1, 2, 3, 2, 0, 0], [11.15, 1610.72, 28.76, 1630.06, 0.17, 14.47, 1, 3, 4, 4, [[11.15, 1610.72, 28.76, 1630.06, 0.17, 4.27], [11.15, 1610.72, 28.76, 1630.06, 4.27, 14.47]], 0], [13.58, 1551.24, 28.76, 1568.64, 1.17, 7.77, 1, 3, 3, 2, 0, 0], [14.02, 1449.94, 28.76, 1468.85, 0.17, 17.87, 1, 3, 3, 5, [[14.02, 1449.94, 28.76, 1468.85, 0.17, 4.27], [14.02, 1449.94, 28.76, 1468.85, 4.27, 17.87]], 0], [20.44, 1349.94, 28.76, 1368.57, 1.17, 14.37, 1, 2, 3, 4, 0, 0], [21.79, 1509.87, 28.76, 1528.76, 1.17, 14.37, 1, 1, 3, 4, 0, 0], [37, 161, 83, 183, 0.03, 7, 2, 8, 4, 2, 0, 0], [51.18, 1449.88, 66.94, 1455.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [51.18, 1455.88, 66.94, 1461.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [51.18, 1461.88, 66.94, 1467.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [51.18, 1467.88, 66.94, 1473.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [51.24, 1349.94, 66.8, 1362.23, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [51.24, 1362.35, 67.25, 1375.13, 0.17, 11.07, 1, 3, 2, 3, [[51.24, 1362.35, 67.25, 1375.13, 0.17, 4.27], [51.24, 1362.35, 67.25, 1375.13, 4.27, 11.07]], 0], [51.24, 1389.25, 67.34, 1400.45, 0.17, 17.47, 1, 3, 2, 5, [[51.24, 1389.25, 67.34, 1400.45, 0.17, 4.27], [51.24, 1389.25, 67.34, 1400.45, 4.27, 17.47]], 0], [51.24, 1400.57, 67.12, 1414.68, 0.17, 14.47, 1, 3, 3, 4, [[51.24, 1400.57, 67.12, 1414.68, 0.17, 4.27], [51.24, 1400.57, 67.12, 1414.68, 4.27, 14.47]], 0], [51.24, 1414.8, 68.29, 1430.06, 1.17, 11.07, 1, 3, 3, 3, 0, 0], [51.24, 1473.94, 67.19, 1487.17, 0.17, 17.87, 1, 3, 2, 5, [[51.24, 1473.94, 67.19, 1487.17, 0.17, 4.27], [51.24, 1473.94, 67.19, 1487.17, 4.27, 17.87]], 0], [51.24, 1487.29, 67.01, 1499.59, 0.17, 11.07, 1, 3, 2, 3, [[51.24, 1487.29, 67.01, 1499.59, 0.17, 4.27], [51.24, 1487.29, 67.01, 1499.59, 4.27, 11.07]], 0], [51.24, 1514.02, 66.73, 1528.76, 0.17, 17.47, 1, 3, 3, 5, [[51.24, 1514.02, 66.73, 1528.76, 0.17, 4.27], [51.24, 1514.02, 66.73, 1528.76, 4.27, 17.47]], 0], [51.24, 1551.24, 68.06, 1561.53, 0.17, 10.67, 1, 3, 2, 3, [[51.24, 1551.24, 68.06, 1561.53, 0.17, 4.27], [51.24, 1551.24, 68.06, 1561.53, 4.27, 10.67]], 0], [51.24, 1575.65, 66.38, 1586.92, 1.17, 13.97, 2, 3, 2, 4, 0, 0], [51.24, 1587.04, 67.75, 1599.64, 1.17, 11.07, 1, 3, 2, 3, 0, 0], [51.24, 1599.76, 68.29, 1614.2, 0.17, 13.87, 2, 3, 3, 4, [[51.24, 1599.76, 68.29, 1614.2, 0.17, 4.27], [51.24, 1599.76, 68.29, 1614.2, 4.27, 13.87]], 0], [51.24, 1614.32, 66.27, 1630.06, 0.17, 10.87, 1, 3, 3, 3, [[51.24, 1614.32, 66.27, 1630.06, 0.17, 4.27], [51.24, 1614.32, 66.27, 1630.06, 4.27, 10.87]], 0], [51.33, 951.33, 92.85, 978.39, 0.17, 46.52, 3, 8, 5, 14, [[51.33, 951.33, 92.85, 978.39, 0.17, 5.4], [51.75, 951.6, 92.43, 978.12, 5.4, 46.52]], 0], [51.33, 1151.33, 92.85, 1178.39, 0.17, 65.05, 3, 8, 5, 19, [[51.33, 1151.33, 92.85, 1178.39, 0.17, 5.5], [52.58, 1152.41, 91.6, 1177.31, 5.5, 19.52], [58.39, 1156.47, 85.79, 1173.25, 19.52, 58.55], [61.71, 1158.64, 82.47, 1171.08, 58.55, 65.05]], 0], [51.33, 1302.47, 92.85, 1329.97, 0.17, 62.5, 2, 8, 5, 18, [[51.33, 1302.47, 92.85, 1329.97, 0.17, 6], [56.73, 1307.7, 87.45, 1324.75, 6, 62.5]], 0], [51.49, 978.94, 92.69, 1032.82, 0.17, 118, 3, 7, 10, 34, [[51.49, 978.94, 92.69, 1032.82, 0.17, 6], [54.79, 989.18, 89.39, 1022.58, 6, 118]], 0], [51.49, 1047.79, 92.69, 1128.21, 0, 188, 3, 7, 12, 34, [[51.49, 1047.79, 92.69, 1128.21, 0.17, 6], [55.61, 1059.85, 88.57, 1116.15, 0, 188]], 0], [51.49, 1178.94, 92.69, 1232.82, 0.17, 110.24, 2, 7, 10, 32, [[51.49, 1178.94, 92.69, 1232.82, 0.17, 5.5], [53.55, 1192.41, 90.63, 1219.35, 5.5, 104], [65.5, 1191.87, 78.68, 1230.66, 5.5, 110.24]], 0], [51.49, 1247.18, 92.69, 1301.92, 0.17, 96, 2, 7, 10, 28, [[51.49, 1247.18, 92.69, 1301.92, 0.17, 6], [56.85, 1257.58, 87.33, 1291.52, 6, 96]], 0], [56.13, 692.39, 62.23, 694.83, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [56.13, 719.6, 62.23, 722.04, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [58.13, 758.83, 127.6, 785.73, 0.17, 9, 1, 12, 5, 3, 0, 0], [63.13, 637.96, 69.23, 640.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [63.13, 665.17, 69.23, 667.61, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [63.13, 692.39, 69.23, 694.83, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [63.13, 719.6, 69.23, 722.04, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [68, 56, 72, 60, 0, 26, 2, 1, 1, 8, 0, 0], [70.13, 637.96, 76.23, 640.4, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [70.13, 665.17, 76.23, 667.61, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [70.13, 719.6, 76.23, 722.04, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [75.61, 1508.34, 92.94, 1519.38, 0.17, 20.77, 1, 3, 2, 6, [[75.61, 1508.34, 92.94, 1519.38, 0.17, 4.27], [75.61, 1508.34, 92.94, 1519.38, 4.27, 20.77]], 0], [75.69, 1519.5, 92.94, 1528.76, 0.17, 17.47, 1, 3, 2, 5, [[75.69, 1519.5, 92.94, 1528.76, 0.17, 4.27], [75.69, 1519.5, 92.94, 1528.76, 4.27, 17.47]], 0], [75.76, 1407.67, 92.94, 1420.8, 0.17, 14.17, 1, 3, 2, 4, [[75.76, 1407.67, 92.94, 1420.8, 0.17, 4.27], [75.76, 1407.67, 92.94, 1420.8, 4.27, 14.17]], 0], [76.37, 1586.03, 92.94, 1600.13, 1.17, 14.37, 1, 3, 3, 4, 0, 0], [76.52, 1473.94, 92.94, 1484.66, 0.17, 13.87, 1, 3, 2, 4, [[76.52, 1473.94, 92.94, 1484.66, 0.17, 4.27], [76.52, 1473.94, 92.94, 1484.66, 4.27, 13.87]], 0], [76.84, 1613.34, 92.94, 1630.06, 0.17, 14.17, 1, 3, 3, 4, [[76.84, 1613.34, 92.94, 1630.06, 0.17, 4.27], [76.84, 1613.34, 92.94, 1630.06, 4.27, 14.17]], 0], [76.98, 1397.77, 92.94, 1407.55, 1.17, 10.77, 1, 3, 2, 3, 0, 0], [77.13, 637.96, 83.23, 640.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [77.13, 665.17, 83.23, 667.61, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [77.13, 719.6, 83.23, 722.04, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [77.24, 1359.3, 93, 1365.3, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1365.3, 93, 1371.3, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1371.3, 93, 1377.3, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1377.3, 93, 1383.3, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1449.88, 93, 1455.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1455.88, 93, 1461.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1461.88, 93, 1467.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1467.88, 93, 1473.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1561.97, 93, 1567.97, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1567.97, 93, 1573.97, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1573.97, 93, 1579.97, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.24, 1579.97, 93, 1585.97, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [77.28, 1600.25, 92.94, 1613.22, 1.17, 14.37, 1, 3, 2, 4, 0, 0], [77.29, 1496.49, 92.94, 1508.22, 0.17, 10.67, 1, 3, 2, 3, [[77.29, 1496.49, 92.94, 1508.22, 0.17, 4.27], [77.29, 1496.49, 92.94, 1508.22, 4.27, 10.67]], 0], [77.54, 1383.36, 92.94, 1397.65, 0.17, 17.47, 1, 3, 3, 5, [[77.54, 1383.36, 92.94, 1397.65, 0.17, 4.27], [77.54, 1383.36, 92.94, 1397.65, 4.27, 17.47]], 0], [77.79, 1551.24, 92.94, 1561.91, 0.17, 17.47, 1, 3, 2, 5, [[77.79, 1551.24, 92.94, 1561.91, 0.17, 4.27], [77.79, 1551.24, 92.94, 1561.91, 4.27, 17.47]], 0], [77.86, 1484.78, 92.94, 1496.37, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [77.88, 1420.92, 92.94, 1430.06, 1.17, 10.77, 2, 3, 2, 3, 0, 0], [78, 1349.94, 92.94, 1359.24, 0.17, 14.47, 1, 3, 2, 4, [[78, 1349.94, 92.94, 1359.24, 0.17, 4.27], [78, 1349.94, 92.94, 1359.24, 4.27, 14.47]], 0], [84.13, 637.96, 90.23, 640.4, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [84.13, 665.17, 90.23, 667.61, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [84.13, 692.39, 90.23, 694.83, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [84.13, 719.6, 90.23, 722.04, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [91.13, 665.17, 97.23, 667.61, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [91.13, 692.39, 97.23, 694.83, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [91.13, 719.6, 97.23, 722.04, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [93, 1122.92, 98.6, 1128.52, 0, 10, 2, 1, 1, 3, 0, 0], [93, 1151.48, 98.6, 1157.08, 0, 10, 2, 1, 1, 3, 0, 0], [93.4, 1325.52, 97.8, 1329.92, 0.2, 5.2, 1, 1, 1, 1, 0, 0], [98.13, 637.96, 104.23, 640.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [98.13, 665.17, 104.23, 667.61, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [98.13, 719.6, 104.23, 722.04, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [105.13, 637.96, 111.23, 640.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [105.13, 665.17, 111.23, 667.61, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [105.13, 692.39, 111.23, 694.83, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [105.13, 719.6, 111.23, 722.04, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [112.13, 637.96, 118.23, 640.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [112.13, 665.17, 118.23, 667.61, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [112.13, 692.39, 118.23, 694.83, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [112.13, 719.6, 118.23, 722.04, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [119.13, 637.96, 125.23, 640.4, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [119.13, 665.17, 125.23, 667.61, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [119.13, 692.39, 125.23, 694.83, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [119.13, 719.6, 125.23, 722.04, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [126.13, 637.96, 132.23, 640.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [126.13, 665.17, 132.23, 667.61, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [126.13, 692.39, 132.23, 694.83, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [126.13, 719.6, 132.23, 722.04, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [133.13, 637.96, 139.23, 640.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [133.13, 665.17, 139.23, 667.61, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [133.13, 692.39, 139.23, 694.83, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [133.13, 719.6, 139.23, 722.04, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [141.4, 1122.92, 147, 1128.52, 0, 10, 2, 1, 1, 3, 0, 0], [141.4, 1151.48, 147, 1157.08, 0, 10, 2, 1, 1, 3, 0, 0], [142.2, 1350.08, 146.6, 1354.48, 0.2, 5.2, 1, 1, 1, 1, 0, 0], [147, 1349.88, 163.34, 1355.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1355.88, 163.34, 1361.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1361.88, 163.34, 1367.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1367.88, 163.34, 1373.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1373.88, 163.34, 1379.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1379.88, 163.34, 1385.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1385.88, 163.34, 1391.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1391.88, 163.34, 1397.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1449.88, 163.34, 1455.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1455.88, 163.34, 1461.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1461.88, 163.34, 1467.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1467.88, 163.34, 1473.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1486.81, 163.34, 1492.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1492.81, 163.34, 1498.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1498.81, 163.34, 1504.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1504.81, 163.34, 1510.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1590.04, 163.34, 1596.04, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1596.04, 163.34, 1602.04, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1602.04, 163.34, 1608.04, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147, 1608.04, 163.34, 1614.04, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [147.06, 1397.94, 164.34, 1410.86, 0.17, 10.87, 1, 3, 2, 3, [[147.06, 1397.94, 164.34, 1410.86, 0.17, 4.27], [147.06, 1397.94, 164.34, 1410.86, 4.27, 10.87]], 0], [147.06, 1410.98, 163.99, 1420.39, 0.17, 10.67, 1, 3, 2, 3, [[147.06, 1410.98, 163.99, 1420.39, 0.17, 4.27], [147.06, 1410.98, 163.99, 1420.39, 4.27, 10.67]], 0], [147.06, 1420.51, 164.7, 1430.06, 0.17, 13.87, 1, 3, 2, 4, [[147.06, 1420.51, 164.7, 1430.06, 0.17, 4.27], [147.06, 1420.51, 164.7, 1430.06, 4.27, 13.87]], 0], [147.06, 1473.94, 162.73, 1486.75, 1.17, 7.57, 1, 3, 2, 2, 0, 0], [147.06, 1510.87, 164.79, 1528.76, 0.17, 10.87, 1, 3, 3, 3, [[147.06, 1510.87, 164.79, 1528.76, 0.17, 4.27], [147.06, 1510.87, 164.79, 1528.76, 4.27, 10.87]], 0], [147.06, 1551.24, 164.43, 1565.85, 1.17, 11.07, 1, 3, 3, 3, 0, 0], [147.06, 1565.97, 164.48, 1577.1, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [147.06, 1577.22, 163.9, 1589.98, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [147.06, 1614.1, 164.82, 1630.06, 0.17, 14.47, 1, 3, 3, 4, [[147.06, 1614.1, 164.82, 1630.06, 0.17, 4.27], [147.06, 1614.1, 164.82, 1630.06, 4.27, 14.47]], 0], [147.15, 951.33, 189.97, 978.39, 0.17, 35.09, 3, 8, 5, 10, [[147.15, 951.33, 189.97, 978.39, 0.17, 5.4], [147.58, 951.6, 189.54, 978.12, 5.4, 35.09]], 0], [147.15, 1101.61, 189.97, 1128.67, 0.17, 64.78, 3, 8, 5, 19, [[147.15, 1101.61, 189.97, 1128.67, 0.17, 5.5], [148.43, 1102.69, 188.69, 1127.59, 5.5, 19.43], [154.43, 1106.75, 182.69, 1123.53, 19.43, 58.3], [157.85, 1108.92, 179.27, 1121.36, 58.3, 64.78]], 0], [147.15, 1151.33, 189.97, 1178.39, 0.17, 58.26, 2, 8, 5, 17, [[147.15, 1151.33, 189.97, 1178.39, 0.17, 6], [152.72, 1156.47, 184.4, 1173.25, 6, 58.26]], 0], [147.15, 1302.47, 189.97, 1329.97, 0.17, 49.85, 3, 8, 5, 15, [[147.15, 1302.47, 189.97, 1329.97, 0.17, 5.4], [147.58, 1302.75, 189.54, 1329.7, 5.4, 49.85]], 0], [147.32, 978.94, 189.8, 1032.82, 0.17, 150, 2, 8, 10, 34, [[147.32, 978.94, 189.8, 1032.82, 0.17, 6], [148.17, 980.02, 188.95, 1031.74, 6, 51], [152.66, 985.71, 184.46, 1026.05, 51, 84], [156.16, 990.14, 180.96, 1021.61, 84, 114], [158.89, 993.61, 178.23, 1018.15, 114, 135], [161.01, 996.31, 176.11, 1015.45, 135, 150]], 0], [147.32, 1178.94, 189.8, 1232.82, 0.17, 138, 3, 8, 10, 34, [[147.32, 1178.94, 189.8, 1232.82, 0.17, 5], [147.32, 1178.94, 189.8, 1232.82, 5, 13.41], [152.84, 1185.94, 184.28, 1225.82, 13.41, 99.36], [154.1, 1188.73, 176.73, 1223.02, 99.36, 138]], 0], [147.32, 1247.18, 189.8, 1301.92, 0.17, 89.6, 3, 8, 10, 26, [[147.32, 1247.18, 189.8, 1301.92, 0.17, 6], [153.27, 1254.84, 183.85, 1294.26, 6, 89.6]], 0], [149.45, 1060.65, 187.67, 1087.59, 0, 132, 2, 7, 5, 34, [[150.89, 1066.65, 165.84, 1081.6, 0, 132], [171.28, 1066.65, 186.23, 1081.6, 0, 132], [149.45, 1060.65, 187.67, 1087.59, 0.17, 5]], 0], [155.39, 653.59, 185.95, 706.41, 0.17, 8, 4, 6, 10, 2, 0, 0], [158.15, 774.91, 160.95, 777.71, 0, 38, 2, 1, 1, 11, 0, 0], [169.27, 774.91, 172.07, 777.71, 0, 38, 2, 1, 1, 11, 0, 0], [172.79, 1385.37, 190.06, 1397.79, 0.17, 10.67, 1, 3, 2, 3, [[172.79, 1385.37, 190.06, 1397.79, 0.17, 4.27], [172.79, 1385.37, 190.06, 1397.79, 4.27, 10.67]], 0], [172.95, 1471.19, 190.06, 1480.61, 1.17, 7.97, 1, 3, 2, 2, 0, 0], [173.07, 1411.91, 190.06, 1422.34, 1.17, 11.07, 1, 3, 2, 3, 0, 0], [173.47, 1513.93, 190.06, 1528.76, 1.17, 10.77, 1, 3, 3, 3, 0, 0], [173.53, 1586.88, 190.06, 1595.88, 1.17, 7.77, 1, 3, 2, 2, 0, 0], [173.61, 1449.94, 190.06, 1460.35, 1.17, 17.67, 1, 3, 2, 5, 0, 0], [173.74, 1606.48, 190.06, 1618.94, 0.17, 14.47, 1, 3, 2, 4, [[173.74, 1606.48, 190.06, 1618.94, 0.17, 4.27], [173.74, 1606.48, 190.06, 1618.94, 4.27, 14.47]], 0], [173.78, 1349.88, 190.12, 1355.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1355.88, 190.12, 1361.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1361.88, 190.12, 1367.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1367.88, 190.12, 1373.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1489.87, 190.12, 1495.87, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1495.87, 190.12, 1501.87, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1501.87, 190.12, 1507.87, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1507.87, 190.12, 1513.87, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1562.82, 190.12, 1568.82, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1568.82, 190.12, 1574.82, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1574.82, 190.12, 1580.82, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.78, 1580.82, 190.12, 1586.82, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [173.92, 1373.94, 190.06, 1385.25, 1.17, 17.67, 1, 3, 2, 5, 0, 0], [174, 1460.47, 190.06, 1471.07, 1.17, 11.37, 1, 3, 2, 3, 0, 0], [174.14, 1551.24, 190.06, 1562.76, 1.17, 13.97, 1, 3, 2, 4, 0, 0], [174.28, 1422.46, 190.06, 1430.06, 1.17, 13.97, 2, 3, 1, 4, 0, 0], [174.37, 1596, 190.06, 1606.36, 0.17, 14.17, 1, 3, 2, 4, [[174.37, 1596, 190.06, 1606.36, 0.17, 4.27], [174.37, 1596, 190.06, 1606.36, 4.27, 14.17]], 0], [174.49, 1619.06, 190.06, 1630.06, 0.17, 10.87, 1, 3, 2, 3, [[174.49, 1619.06, 190.06, 1630.06, 0.17, 4.27], [174.49, 1619.06, 190.06, 1630.06, 4.27, 10.87]], 0], [174.53, 1480.73, 190.06, 1489.81, 1.17, 13.97, 1, 3, 2, 4, 0, 0], [210.03, 1051.23, 248.85, 1081.63, 0.17, 71.2, 3, 7, 6, 21, [[210.03, 1051.23, 248.85, 1081.63, 0.17, 5.5], [211.19, 1052.45, 247.68, 1080.41, 5.5, 21.36], [216.63, 1057.01, 242.25, 1075.85, 21.36, 64.08], [219.73, 1059.44, 239.14, 1073.42, 64.08, 71.2]], 0], [210.03, 1198.37, 248.85, 1228.77, 0.17, 53.16, 3, 7, 6, 16, [[210.03, 1198.37, 248.85, 1228.77, 0.17, 5.4], [210.42, 1198.68, 248.46, 1228.47, 5.4, 53.16]], 0], [210.03, 1251.23, 248.85, 1282.15, 0.17, 59.96, 3, 7, 6, 18, [[210.03, 1251.23, 248.85, 1282.15, 0.17, 5.4], [210.42, 1251.54, 248.46, 1281.84, 5.4, 59.96]], 0], [210.17, 951.76, 248.71, 1028.34, 0.17, 176, 3, 7, 12, 34, [[210.17, 951.76, 248.71, 1028.34, 0.17, 5], [210.17, 951.76, 248.71, 1028.34, 5, 15.48], [215.18, 961.72, 243.7, 1018.38, 15.48, 126.72], [216.32, 965.68, 236.85, 1014.42, 126.72, 176]], 0], [210.17, 1082.18, 248.71, 1128.82, 0.17, 118, 2, 7, 8, 34, [[210.17, 1082.18, 248.71, 1128.82, 0.17, 6], [215.18, 1091.04, 243.7, 1119.96, 6, 118]], 0], [210.17, 1151.18, 248.71, 1197.82, 0.17, 126, 2, 7, 8, 34, [[210.17, 1151.18, 248.71, 1197.82, 0.17, 6], [210.94, 1152.11, 247.93, 1196.89, 6, 42.84], [215.01, 1157.04, 243.87, 1191.97, 42.84, 70.56], [218.19, 1160.88, 240.69, 1188.12, 70.56, 95.76], [220.66, 1163.88, 238.22, 1185.13, 95.76, 113.4], [222.59, 1166.21, 236.29, 1182.79, 113.4, 126]], 0], [210.17, 1282.7, 248.71, 1330.12, 0.17, 118, 3, 7, 9, 34, [[210.17, 1282.7, 248.71, 1330.12, 0.17, 6], [213.26, 1291.71, 245.62, 1321.11, 6, 118]], 0], [214.83, 757.96, 220.93, 760.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [214.83, 764.9, 220.93, 767.34, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [214.83, 771.84, 220.93, 774.28, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [214.83, 778.78, 220.93, 781.22, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [218.28, 651.16, 229.48, 662.36, 0, 11, 2, 2, 2, 3, 0, 0], [218.28, 697.64, 229.48, 708.84, 0, 11, 2, 2, 2, 3, 0, 0], [221.83, 757.96, 227.93, 760.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [221.83, 771.84, 227.93, 774.28, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [221.83, 778.78, 227.93, 781.22, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [228.83, 757.96, 234.93, 760.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [228.83, 771.84, 234.93, 774.28, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [228.83, 778.78, 234.93, 781.22, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [235.83, 757.96, 241.93, 760.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [235.83, 771.84, 241.93, 774.28, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [235.83, 778.78, 241.93, 781.22, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [238.28, 651.16, 249.48, 662.36, 0, 11, 2, 2, 2, 3, 0, 0], [238.28, 697.64, 249.48, 708.84, 0, 11, 2, 2, 2, 3, 0, 0], [242.83, 757.96, 248.93, 760.4, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [242.83, 764.9, 248.93, 767.34, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [242.83, 778.78, 248.93, 781.22, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [249.83, 757.96, 255.93, 760.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [249.83, 764.9, 255.93, 767.34, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [249.83, 771.84, 255.93, 774.28, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [249.83, 778.78, 255.93, 781.22, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [254.95, 951.33, 282.59, 977.96, 0.17, 101.52, 3, 5, 5, 30, [[254.95, 951.33, 282.59, 977.96, 0.17, 5], [254.95, 951.33, 282.59, 977.96, 5, 13.2], [258.54, 954.79, 279, 974.5, 13.2, 73.1], [259.36, 956.17, 274.09, 973.12, 73.1, 101.52]], 0], [254.95, 978.76, 282.59, 1002.76, 0.17, 107.01, 3, 5, 4, 31, [[254.95, 978.76, 282.59, 1002.76, 0.17, 5], [254.95, 978.76, 282.59, 1002.76, 5, 13.26], [258.54, 981.88, 279, 999.64, 13.26, 77.05], [259.36, 983.12, 274.09, 998.39, 77.05, 107.01]], 0], [254.95, 1003.56, 282.59, 1028.77, 0.17, 17.87, 1, 5, 5, 5, [[254.95, 1003.56, 282.59, 1028.77, 0.17, 4.27], [254.95, 1003.56, 282.59, 1028.77, 4.27, 17.87]], 0], [254.95, 1051.23, 282.59, 1078.51, 0.17, 42.92, 3, 5, 5, 13, [[254.95, 1051.23, 282.59, 1078.51, 0.17, 5.4], [255.23, 1051.5, 282.31, 1078.24, 5.4, 42.92]], 0], [254.95, 1079.31, 282.59, 1104.36, 0.17, 59.84, 3, 5, 5, 18, [[254.95, 1079.31, 282.59, 1104.36, 0.17, 5.4], [255.23, 1079.56, 282.31, 1104.11, 5.4, 59.84]], 0], [254.95, 1105.16, 282.59, 1128.67, 0.17, 36.28, 3, 5, 4, 11, [[254.95, 1105.16, 282.59, 1128.67, 0.17, 5.4], [255.23, 1105.4, 282.31, 1128.43, 5.4, 36.28]], 0], [254.95, 1151.33, 282.59, 1178.62, 0.17, 58.74, 3, 5, 5, 17, [[254.95, 1151.33, 282.59, 1178.62, 0.17, 5.4], [255.23, 1151.6, 282.31, 1178.35, 5.4, 58.74]], 0], [254.95, 1179.42, 282.59, 1200.65, 0.17, 21.27, 1, 5, 4, 6, [[254.95, 1179.42, 282.59, 1200.65, 0.17, 4.27], [254.95, 1179.42, 282.59, 1200.65, 4.27, 21.27]], 0], [254.95, 1201.45, 282.59, 1228.77, 0.17, 36.32, 3, 5, 5, 11, [[254.95, 1201.45, 282.59, 1228.77, 0.17, 5.4], [255.23, 1201.73, 282.31, 1228.5, 5.4, 36.32]], 0], [254.95, 1251.23, 282.59, 1279.07, 0.17, 17.47, 1, 5, 5, 5, [[254.95, 1251.23, 282.59, 1279.07, 0.17, 4.27], [254.95, 1251.23, 282.59, 1279.07, 4.27, 17.47]], 0], [254.95, 1279.87, 282.59, 1305.03, 0.17, 33.48, 3, 5, 5, 10, [[254.95, 1279.87, 282.59, 1305.03, 0.17, 5.4], [255.23, 1280.12, 282.31, 1304.77, 5.4, 33.48]], 0], [254.95, 1305.83, 282.59, 1329.97, 0.17, 58.14, 3, 5, 4, 17, [[254.95, 1305.83, 282.59, 1329.97, 0.17, 5.4], [255.23, 1306.07, 282.31, 1329.73, 5.4, 58.14]], 0], [256.83, 757.96, 262.93, 760.4, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [256.83, 764.9, 262.93, 767.34, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [256.83, 771.84, 262.93, 774.28, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [258.28, 651.16, 269.48, 662.36, 0, 11, 2, 2, 2, 3, 0, 0], [258.28, 697.64, 269.48, 708.84, 0, 11, 2, 2, 2, 3, 0, 0], [263.83, 757.96, 269.93, 760.4, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [263.83, 764.9, 269.93, 767.34, 0.16, 2.76, 4, 1, 1, 1, 0, 0], [263.83, 771.84, 269.93, 774.28, 0.16, 5.36, 4, 1, 1, 2, 0, 0], [263.83, 778.78, 269.93, 781.22, 0.16, 7.96, 2, 1, 1, 2, 0, 0], [268, -15, 277.46, 55, 0, 6.56, 4, 2, 12, 2, 0, 0], [282.89, 951.33, 308.67, 977.55, 0.17, 53.36, 3, 5, 5, 16, [[282.89, 951.33, 308.67, 977.55, 0.17, 5.4], [283.15, 951.59, 308.41, 977.29, 5.4, 53.36]], 0], [282.89, 978.35, 308.67, 1002.01, 0.17, 51.58, 3, 5, 4, 15, [[282.89, 978.35, 308.67, 1002.01, 0.17, 5.4], [283.15, 978.59, 308.41, 1001.77, 5.4, 51.58]], 0], [282.89, 1002.81, 308.67, 1028.77, 0.17, 34.69, 3, 5, 5, 10, [[282.89, 1002.81, 308.67, 1028.77, 0.17, 5.4], [283.15, 1003.07, 308.41, 1028.51, 5.4, 34.69]], 0], [282.89, 1051.23, 308.67, 1074.31, 0.17, 63.99, 3, 5, 4, 19, [[282.89, 1051.23, 308.67, 1074.31, 0.17, 5.4], [283.15, 1051.46, 308.41, 1074.08, 5.4, 63.99]], 0], [282.89, 1075.11, 308.67, 1103.22, 0.17, 61.17, 3, 5, 5, 18, [[282.89, 1075.11, 308.67, 1103.22, 0.17, 5.5], [283.66, 1076.24, 307.9, 1102.09, 5.5, 18.35], [287.27, 1080.45, 304.29, 1097.88, 18.35, 55.05], [289.34, 1082.7, 302.23, 1095.63, 55.05, 61.17]], 0], [282.89, 1104.02, 308.67, 1128.67, 0.17, 37.48, 3, 5, 4, 11, [[282.89, 1104.02, 308.67, 1128.67, 0.17, 5.4], [283.15, 1104.26, 308.41, 1128.42, 5.4, 37.48]], 0], [282.89, 1151.33, 308.67, 1179.5, 0.17, 77.02, 3, 5, 5, 23, [[282.89, 1151.33, 308.67, 1179.5, 0.17, 5.5], [283.66, 1152.46, 307.9, 1178.37, 5.5, 23.11], [287.27, 1156.68, 304.29, 1174.15, 23.11, 69.32], [289.34, 1158.94, 302.23, 1171.89, 69.32, 77.02]], 0], [282.89, 1180.3, 308.67, 1202.73, 0.17, 92.12, 3, 5, 4, 27, [[282.89, 1180.3, 308.67, 1202.73, 0.17, 5], [282.89, 1180.3, 308.67, 1202.73, 5, 13.73], [286.24, 1183.21, 305.32, 1199.81, 13.73, 66.32], [287.01, 1184.38, 300.74, 1198.65, 66.32, 92.12]], 0], [282.89, 1203.53, 308.67, 1228.77, 0.17, 58.86, 3, 5, 5, 17, [[282.89, 1203.53, 308.67, 1228.77, 0.17, 5.4], [283.15, 1203.78, 308.41, 1228.52, 5.4, 58.86]], 0], [282.89, 1251.23, 308.67, 1277.12, 0.17, 35.01, 3, 5, 5, 10, [[282.89, 1251.23, 308.67, 1277.12, 0.17, 5.4], [283.15, 1251.49, 308.41, 1276.86, 5.4, 35.01]], 0], [282.89, 1277.92, 308.67, 1303.81, 0.17, 20.27, 1, 5, 5, 6, [[282.89, 1277.92, 308.67, 1303.81, 0.17, 4.27], [282.89, 1277.92, 308.67, 1303.81, 4.27, 20.27]], 0], [282.89, 1304.61, 308.67, 1329.97, 0.17, 40.29, 3, 5, 5, 12, [[282.89, 1304.61, 308.67, 1329.97, 0.17, 5.4], [283.15, 1304.86, 308.41, 1329.72, 5.4, 40.29]], 0], [284.09, 758.38, 305.85, 780.79, 0.17, 8, 4, 4, 4, 2, 0, 0], [331.18, 1449.88, 349.18, 1455.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1455.88, 349.18, 1461.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1461.88, 349.18, 1467.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1467.88, 349.18, 1473.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1488.84, 349.18, 1494.84, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1494.84, 349.18, 1500.84, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1500.84, 349.18, 1506.84, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1506.84, 349.18, 1512.84, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1597.05, 349.18, 1603.05, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1603.05, 349.18, 1609.05, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1609.05, 349.18, 1615.05, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.18, 1615.05, 349.18, 1621.05, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [331.24, 1349.94, 348.81, 1361.42, 0.17, 13.87, 2, 3, 2, 4, [[331.24, 1349.94, 348.81, 1361.42, 0.17, 4.27], [331.24, 1349.94, 348.81, 1361.42, 4.27, 13.87]], 0], [331.24, 1361.54, 349.74, 1375.12, 0.17, 11.07, 1, 3, 2, 3, [[331.24, 1361.54, 349.74, 1375.12, 0.17, 4.27], [331.24, 1361.54, 349.74, 1375.12, 4.27, 11.07]], 0], [331.24, 1375.24, 348.75, 1387.48, 0.17, 14.47, 1, 3, 2, 4, [[331.24, 1375.24, 348.75, 1387.48, 0.17, 4.27], [331.24, 1375.24, 348.75, 1387.48, 4.27, 14.47]], 0], [331.24, 1387.6, 349.09, 1402.34, 1.17, 10.77, 1, 3, 3, 3, 0, 0], [331.24, 1416.46, 350.55, 1430.06, 0.17, 11.07, 1, 4, 2, 3, [[331.24, 1416.46, 350.55, 1430.06, 0.17, 4.27], [331.24, 1416.46, 350.55, 1430.06, 4.27, 11.07]], 0], [331.24, 1473.94, 350.88, 1488.78, 1.17, 7.57, 1, 4, 3, 2, 0, 0], [331.24, 1512.9, 349.41, 1528.76, 1.17, 7.97, 1, 3, 3, 2, 0, 0], [331.24, 1551.24, 350.03, 1563.45, 1.17, 10.77, 1, 3, 2, 3, 0, 0], [331.24, 1563.57, 348.83, 1572.54, 1.17, 11.37, 1, 3, 2, 3, 0, 0], [331.24, 1572.66, 351.08, 1582.39, 1.17, 7.57, 1, 4, 2, 2, 0, 0], [331.24, 1582.51, 349.53, 1596.99, 1.17, 7.57, 2, 3, 3, 2, 0, 0], [331.24, 1621.11, 348.57, 1630.06, 0.17, 11.07, 1, 3, 2, 3, [[331.24, 1621.11, 348.57, 1630.06, 0.17, 4.27], [331.24, 1621.11, 348.57, 1630.06, 4.27, 11.07]], 0], [331.33, 951.33, 355.81, 974.35, 0.17, 76.42, 2, 4, 4, 22, [[331.33, 951.33, 355.81, 974.35, 0.17, 6], [334.51, 955.7, 352.62, 969.97, 6, 76.42]], 0], [331.33, 975.15, 355.81, 1003.7, 0.17, 60.51, 3, 4, 5, 18, [[331.33, 975.15, 355.81, 1003.7, 0.17, 5.5], [332.06, 976.29, 355.07, 1002.56, 5.5, 18.15], [335.49, 980.57, 351.65, 998.28, 18.15, 54.46], [337.45, 982.86, 349.69, 995.99, 54.46, 60.51]], 0], [331.33, 1004.5, 355.81, 1028.77, 0.17, 39.86, 3, 4, 4, 12, [[331.33, 1004.5, 355.81, 1028.77, 0.17, 5.4], [331.57, 1004.75, 355.56, 1028.53, 5.4, 39.86]], 0], [331.33, 1151.33, 355.81, 1177.95, 0.17, 48.08, 3, 4, 5, 14, [[331.33, 1151.33, 355.81, 1177.95, 0.17, 5.4], [331.57, 1151.6, 355.56, 1177.68, 5.4, 48.08]], 0], [331.33, 1178.75, 355.81, 1200.9, 0.17, 78.65, 2, 4, 4, 23, [[331.33, 1178.75, 355.81, 1200.9, 0.17, 6], [334.51, 1182.96, 352.62, 1196.69, 6, 78.65]], 0], [331.33, 1201.7, 355.81, 1228.77, 0.17, 52.26, 3, 4, 5, 15, [[331.33, 1201.7, 355.81, 1228.77, 0.17, 5.4], [331.57, 1201.97, 355.56, 1228.5, 5.4, 52.26]], 0], [331.33, 1251.23, 355.81, 1274.74, 0.17, 85.43, 2, 4, 4, 25, [[331.33, 1251.23, 355.81, 1274.74, 0.17, 6], [334.51, 1255.7, 352.62, 1270.28, 6, 85.43]], 0], [331.33, 1275.54, 355.81, 1303.26, 0.17, 42.12, 3, 4, 5, 12, [[331.33, 1275.54, 355.81, 1303.26, 0.17, 5.4], [331.57, 1275.82, 355.56, 1302.98, 5.4, 42.12]], 0], [331.33, 1304.06, 355.81, 1329.97, 0.17, 81.42, 2, 4, 5, 24, [[331.33, 1304.06, 355.81, 1329.97, 0.17, 6], [334.51, 1308.98, 352.62, 1325.05, 6, 81.42]], 0], [339.58, 754.13, 350.78, 765.33, 0, 11, 2, 2, 2, 3, 0, 0], [339.58, 773.85, 350.78, 785.05, 0, 11, 2, 2, 2, 3, 0, 0], [359.58, 754.13, 370.78, 765.33, 0, 11, 2, 2, 2, 3, 0, 0], [359.58, 773.85, 370.78, 785.05, 0, 11, 2, 2, 2, 3, 0, 0], [361.91, 1004.19, 398.77, 1028.77, 0.17, 64.83, 3, 7, 4, 19, [[361.91, 1004.19, 398.77, 1028.77, 0.17, 5.5], [363.01, 1005.18, 397.66, 1027.79, 5.5, 19.45], [368.17, 1008.86, 392.5, 1024.1, 19.45, 58.35], [371.12, 1010.83, 389.55, 1022.13, 58.35, 64.83]], 0], [361.91, 1198.37, 398.77, 1228.77, 0.17, 57.8, 3, 7, 6, 17, [[361.91, 1198.37, 398.77, 1228.77, 0.17, 5.4], [362.27, 1198.68, 398.4, 1228.47, 5.4, 57.8]], 0], [361.91, 1251.23, 398.77, 1282.15, 0.17, 38.45, 3, 7, 6, 11, [[361.91, 1251.23, 398.77, 1282.15, 0.17, 5.4], [362.27, 1251.54, 398.4, 1281.84, 5.4, 38.45]], 0], [362.03, 1151.18, 398.64, 1197.82, 0.17, 88, 3, 7, 8, 26, [[362.03, 1151.18, 398.64, 1197.82, 0.17, 5.5], [363.13, 1153.05, 397.54, 1195.96, 5.5, 26.4], [368.26, 1160.04, 392.42, 1188.96, 26.4, 79.2], [371.19, 1163.77, 389.49, 1185.23, 79.2, 88]], 0], [362.03, 1282.7, 398.64, 1330.12, 0.17, 150, 2, 7, 9, 34, [[362.03, 1282.7, 398.64, 1330.12, 0.17, 6], [362.77, 1283.64, 397.91, 1329.17, 6, 51], [366.63, 1288.65, 394.04, 1324.16, 51, 84], [369.65, 1292.56, 391.03, 1320.26, 84, 114], [372, 1295.61, 388.68, 1317.21, 114, 135], [373.83, 1297.98, 386.84, 1314.83, 135, 150]], 0], [379.58, 754.13, 390.78, 765.33, 0, 11, 2, 2, 2, 3, 0, 0], [379.58, 773.85, 390.78, 785.05, 0, 11, 2, 2, 2, 3, 0, 0], [380.94, 1399.87, 400.06, 1410.4, 1.17, 11.37, 1, 3, 2, 3, 0, 0], [381.35, 1349.94, 400.06, 1362.78, 1.17, 7.77, 1, 3, 2, 2, 0, 0], [381.58, 1449.94, 400.06, 1463.51, 1.17, 11.37, 1, 3, 2, 3, 0, 0], [381.64, 1362.9, 400.06, 1374.93, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [381.64, 1613.08, 400.06, 1630.06, 0.17, 17.47, 1, 3, 3, 5, [[381.64, 1613.08, 400.06, 1630.06, 0.17, 4.27], [381.64, 1613.08, 400.06, 1630.06, 4.27, 17.47]], 0], [381.76, 1584.57, 400.06, 1598.22, 0.17, 14.17, 1, 3, 2, 4, [[381.76, 1584.57, 400.06, 1598.22, 0.17, 4.27], [381.76, 1584.57, 400.06, 1598.22, 4.27, 14.17]], 0], [381.84, 1385.21, 400.06, 1399.75, 1.17, 7.77, 1, 3, 3, 2, 0, 0], [381.86, 1513.39, 400.06, 1528.76, 1.17, 17.67, 1, 3, 3, 5, 0, 0], [382.09, 1598.34, 400.06, 1612.96, 1.17, 11.07, 1, 3, 3, 3, 0, 0], [382.12, 1463.63, 400.06, 1475.27, 0.17, 14.47, 1, 3, 2, 4, [[382.12, 1463.63, 400.06, 1475.27, 0.17, 4.27], [382.12, 1463.63, 400.06, 1475.27, 4.27, 14.47]], 0], [382.12, 1475.33, 400.12, 1481.33, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1481.33, 400.12, 1487.33, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1487.33, 400.12, 1493.33, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1493.33, 400.12, 1499.33, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1551.18, 400.12, 1557.18, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1557.18, 400.12, 1563.18, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1563.18, 400.12, 1569.18, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.12, 1569.18, 400.12, 1575.18, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [382.29, 1410.52, 400.06, 1430.06, 1.17, 7.77, 1, 3, 4, 2, 0, 0], [382.35, 1375.05, 400.06, 1385.09, 0.17, 14.17, 1, 3, 2, 4, [[382.35, 1375.05, 400.06, 1385.09, 0.17, 4.27], [382.35, 1375.05, 400.06, 1385.09, 4.27, 14.17]], 0], [382.93, 1575.24, 400.06, 1584.45, 1.17, 7.77, 1, 3, 2, 2, 0, 0], [403.5, -40, 411.06, 16, 0, 5.06, 4, 1, 10, 1, 0, 0], [403.5, 22, 412.74, 78, 0, 5.94, 4, 2, 10, 2, 0, 0], [403.5, 84, 412.74, 140, 0, 5.94, 4, 2, 10, 2, 0, 0], [404, 165.5, 416, 178.5, 0.02, 10, 2, 2, 2, 3, [[404.5, 166, 415.5, 178, 0.02, 6], [404, 165.5, 416, 178.5, 6, 10]], 0], [404.75, 240.8, 407.25, 253.6, 0, 3.8, 4, 1, 2, 1, 0, 0], [414.15, 240.8, 416.65, 253.6, 0, 3.8, 4, 1, 2, 1, 0, 0], [419.88, 1377.81, 437.88, 1383.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [419.88, 1383.81, 437.88, 1389.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [419.88, 1389.81, 437.88, 1395.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [419.88, 1395.81, 437.88, 1401.81, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [419.94, 1349.94, 438.57, 1363.04, 0.17, 14.17, 1, 3, 2, 4, [[419.94, 1349.94, 438.57, 1363.04, 0.17, 4.27], [419.94, 1349.94, 438.57, 1363.04, 4.27, 14.17]], 0], [419.94, 1363.16, 439.78, 1377.75, 0.17, 17.87, 1, 4, 3, 5, [[419.94, 1363.16, 439.78, 1377.75, 0.17, 4.27], [419.94, 1363.16, 439.78, 1377.75, 4.27, 17.87]], 0], [419.94, 1401.87, 438.69, 1414.42, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [419.94, 1414.54, 439.04, 1430.06, 1.17, 7.57, 2, 3, 3, 2, 0, 0], [419.94, 1449.94, 438.23, 1460.15, 0.17, 14.47, 1, 3, 2, 4, [[419.94, 1449.94, 438.23, 1460.15, 0.17, 4.27], [419.94, 1449.94, 438.23, 1460.15, 4.27, 14.47]], 0], [419.94, 1460.27, 439, 1470.52, 1.17, 18.17, 1, 3, 2, 5, 0, 0], [419.94, 1485.12, 438.07, 1499.84, 0.17, 17.07, 1, 3, 3, 5, [[419.94, 1485.12, 438.07, 1499.84, 0.17, 4.27], [419.94, 1485.12, 438.07, 1499.84, 4.27, 17.07]], 0], [419.94, 1499.96, 437.46, 1514.72, 1.17, 13.97, 2, 3, 3, 4, 0, 0], [419.94, 1514.84, 438.24, 1528.76, 0.17, 13.87, 2, 3, 3, 4, [[419.94, 1514.84, 438.24, 1528.76, 0.17, 4.27], [419.94, 1514.84, 438.24, 1528.76, 4.27, 13.87]], 0], [419.94, 1551.24, 437.18, 1561.95, 1.17, 7.77, 1, 3, 2, 2, 0, 0], [419.94, 1576.07, 438.89, 1590.77, 1.17, 14.37, 1, 3, 3, 4, 0, 0], [419.94, 1590.89, 437.08, 1603.47, 0.17, 17.07, 1, 3, 2, 5, [[419.94, 1590.89, 437.08, 1603.47, 0.17, 4.27], [419.94, 1590.89, 437.08, 1603.47, 4.27, 17.07]], 0], [419.94, 1603.59, 437.8, 1614.27, 0.17, 14.47, 1, 3, 2, 4, [[419.94, 1603.59, 437.8, 1614.27, 0.17, 4.27], [419.94, 1603.59, 437.8, 1614.27, 4.27, 14.47]], 0], [419.94, 1614.39, 437.15, 1630.06, 1.17, 14.77, 1, 3, 3, 4, 0, 0], [421.23, 1098.27, 458.15, 1128.67, 0.17, 66.06, 3, 7, 6, 19, [[421.23, 1098.27, 458.15, 1128.67, 0.17, 5.5], [422.34, 1099.49, 457.05, 1127.45, 5.5, 19.82], [427.51, 1104.05, 451.88, 1122.89, 19.82, 59.46], [430.46, 1106.48, 448.92, 1120.46, 59.46, 66.06]], 0], [421.23, 1151.33, 458.15, 1181.73, 0.17, 31, 3, 7, 6, 9, [[421.23, 1151.33, 458.15, 1181.73, 0.17, 5.4], [421.6, 1151.63, 457.78, 1181.42, 5.4, 31]], 0], [421.36, 951.76, 458.02, 1028.34, 0.17, 226, 3, 7, 12, 34, [[421.36, 951.76, 458.02, 1028.34, 0.17, 6], [422.83, 973.18, 434.07, 984.43, 6, 140.12], [422.83, 984.43, 434.07, 995.67, 6, 226], [422.83, 995.67, 434.07, 1006.92, 6, 113], [434.07, 973.18, 445.31, 984.43, 6, 226], [434.07, 984.43, 445.31, 995.67, 6, 226], [434.07, 995.67, 445.31, 1006.92, 6, 185.32], [445.31, 973.18, 456.56, 984.43, 6, 113], [445.31, 984.43, 456.56, 995.67, 6, 185.32], [445.31, 995.67, 456.56, 1006.92, 6, 140.12]], 0], [421.36, 1051.08, 458.02, 1097.72, 0.17, 113.6, 3, 7, 8, 33, [[421.36, 1051.08, 458.02, 1097.72, 0.17, 6], [426.49, 1057.61, 452.89, 1091.19, 6, 113.6]], 0], [421.36, 1182.28, 458.02, 1228.92, 0.17, 134, 3, 7, 8, 34, [[421.36, 1182.28, 458.02, 1228.92, 0.17, 6], [424.29, 1191.14, 455.09, 1220.06, 6, 134]], 0], [421.36, 1251.67, 458.02, 1329.53, 0.17, 176, 3, 7, 12, 34, [[421.36, 1251.67, 458.02, 1329.53, 0.17, 5], [421.36, 1251.67, 458.02, 1329.53, 5, 14.99], [426.13, 1261.79, 453.26, 1319.41, 14.99, 126.72], [427.21, 1265.83, 446.75, 1315.37, 126.72, 176]], 0], [422.09, 664.15, 573.66, 716.97, 0.17, 9, 4, 12, 10, 3, 0, 0], [423.55, 240.8, 426.05, 253.6, 0, 3.8, 4, 1, 2, 1, 0, 0], [432.95, 240.8, 435.45, 253.6, 0, 3.8, 4, 1, 2, 1, 0, 0], [464.25, 951.33, 488.77, 977.96, 0.17, 49.87, 3, 4, 5, 15, [[464.25, 951.33, 488.77, 977.96, 0.17, 5.4], [464.5, 951.6, 488.52, 977.69, 5.4, 49.87]], 0], [464.25, 978.76, 488.77, 1002.43, 0.17, 41.15, 3, 4, 4, 12, [[464.25, 978.76, 488.77, 1002.43, 0.17, 5.4], [464.5, 979, 488.52, 1002.19, 5.4, 41.15]], 0], [464.25, 1003.23, 488.77, 1028.77, 0.17, 40.68, 3, 4, 5, 12, [[464.25, 1003.23, 488.77, 1028.77, 0.17, 5.4], [464.5, 1003.48, 488.52, 1028.51, 5.4, 40.68]], 0], [464.25, 1051.23, 488.77, 1078.93, 0.17, 17.07, 2, 4, 5, 5, [[464.25, 1051.23, 488.77, 1078.93, 0.17, 4.27], [464.25, 1051.23, 488.77, 1078.93, 4.27, 17.07]], 0], [464.25, 1079.73, 488.77, 1102.42, 0.17, 56.46, 3, 4, 4, 17, [[464.25, 1079.73, 488.77, 1102.42, 0.17, 5.4], [464.5, 1079.96, 488.52, 1102.19, 5.4, 56.46]], 0], [464.25, 1103.22, 488.77, 1128.67, 0.17, 63.1, 3, 4, 5, 19, [[464.25, 1103.22, 488.77, 1128.67, 0.17, 5.4], [464.5, 1103.47, 488.52, 1128.42, 5.4, 63.1]], 0], [464.25, 1151.33, 488.77, 1174.33, 0.17, 86.5, 2, 4, 4, 25, [[464.25, 1151.33, 488.77, 1174.33, 0.17, 6], [467.44, 1155.7, 485.58, 1169.96, 6, 86.5]], 0], [464.25, 1175.13, 488.77, 1204.23, 0.17, 58.78, 3, 4, 5, 17, [[464.25, 1175.13, 488.77, 1204.23, 0.17, 5.4], [464.5, 1175.42, 488.52, 1203.94, 5.4, 58.78]], 0], [464.25, 1205.03, 488.77, 1228.77, 0.17, 54.31, 3, 4, 4, 16, [[464.25, 1205.03, 488.77, 1228.77, 0.17, 5.4], [464.5, 1205.27, 488.52, 1228.53, 5.4, 54.31]], 0], [464.25, 1251.23, 488.77, 1278.88, 0.17, 20.77, 1, 4, 5, 6, [[464.25, 1251.23, 488.77, 1278.88, 0.17, 4.27], [464.25, 1251.23, 488.77, 1278.88, 4.27, 20.77]], 0], [464.25, 1279.68, 488.77, 1305.01, 0.17, 43.85, 3, 4, 5, 13, [[464.25, 1279.68, 488.77, 1305.01, 0.17, 5.4], [464.5, 1279.93, 488.52, 1304.76, 5.4, 43.85]], 0], [464.25, 1305.81, 488.77, 1329.97, 0.17, 53.51, 3, 4, 4, 16, [[464.25, 1305.81, 488.77, 1329.97, 0.17, 5.4], [464.5, 1306.05, 488.52, 1329.73, 5.4, 53.51]], 0], [470.76, 1623.14, 490.06, 1630.06, 1.17, 7.57, 2, 4, 1, 2, 0, 0], [471.15, 1462.63, 490.06, 1471.97, 0.17, 14.47, 1, 3, 2, 4, [[471.15, 1462.63, 490.06, 1471.97, 0.17, 4.27], [471.15, 1462.63, 490.06, 1471.97, 4.27, 14.47]], 0], [471.22, 1510.09, 490.06, 1528.76, 0.17, 10.87, 1, 3, 3, 3, [[471.22, 1510.09, 490.06, 1528.76, 0.17, 4.27], [471.22, 1510.09, 490.06, 1528.76, 4.27, 10.87]], 0], [471.24, 1349.94, 490.06, 1362.22, 0.17, 17.07, 2, 3, 2, 5, [[471.24, 1349.94, 490.06, 1362.22, 0.17, 4.27], [471.24, 1349.94, 490.06, 1362.22, 4.27, 17.07]], 0], [471.59, 1449.94, 490.06, 1462.51, 1.17, 11.37, 1, 3, 2, 3, 0, 0], [472.09, 1551.24, 490.06, 1564.25, 0.17, 10.87, 1, 3, 2, 3, [[472.09, 1551.24, 490.06, 1564.25, 0.17, 4.27], [472.09, 1551.24, 490.06, 1564.25, 4.27, 10.87]], 0], [472.12, 1362.28, 490.12, 1368.28, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1368.28, 490.12, 1374.28, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1374.28, 490.12, 1380.28, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1380.28, 490.12, 1386.28, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1472.03, 490.12, 1478.03, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1478.03, 490.12, 1484.03, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1484.03, 490.12, 1490.03, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1490.03, 490.12, 1496.03, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1575.08, 490.12, 1581.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1581.08, 490.12, 1587.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1587.08, 490.12, 1593.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1593.08, 490.12, 1599.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1599.08, 490.12, 1605.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1605.08, 490.12, 1611.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1611.08, 490.12, 1617.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.12, 1617.08, 490.12, 1623.08, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [472.2, 1412.21, 490.06, 1430.06, 1.17, 7.97, 1, 3, 3, 2, 0, 0], [472.55, 1564.37, 490.06, 1575.02, 1.17, 13.97, 2, 3, 2, 4, 0, 0], [472.8, 1386.34, 490.06, 1397.71, 0.17, 13.87, 2, 3, 2, 4, [[472.8, 1386.34, 490.06, 1397.71, 0.17, 4.27], [472.8, 1386.34, 490.06, 1397.71, 4.27, 13.87]], 0], [475.46, 762.87, 578.51, 785.28, 0.17, 9, 4, 12, 4, 3, 0, 0], [509.88, 1451.26, 527.88, 1457.26, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [509.88, 1457.26, 527.88, 1463.26, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [509.88, 1463.26, 527.88, 1469.26, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [509.88, 1469.26, 527.88, 1475.26, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [509.94, 1349.94, 527.32, 1364.73, 1.17, 14.37, 1, 3, 3, 4, 0, 0], [509.94, 1364.85, 529.1, 1374.09, 1.17, 11.07, 1, 3, 2, 3, 0, 0], [509.94, 1374.21, 529.47, 1388.83, 0.17, 17.87, 1, 4, 3, 5, [[509.94, 1374.21, 529.47, 1388.83, 0.17, 4.27], [509.94, 1374.21, 529.47, 1388.83, 4.27, 17.87]], 0], [509.94, 1388.95, 529.26, 1398.67, 1.17, 7.97, 1, 4, 2, 2, 0, 0], [509.94, 1398.79, 529.48, 1413.17, 0.17, 11.07, 1, 4, 3, 3, [[509.94, 1398.79, 529.48, 1413.17, 0.17, 4.27], [509.94, 1398.79, 529.48, 1413.17, 4.27, 11.07]], 0], [509.94, 1413.29, 528.4, 1424.18, 1.17, 10.77, 2, 3, 2, 3, 0, 0], [509.94, 1424.3, 529.36, 1439.94, 1.17, 14.77, 1, 4, 3, 4, 0, 0], [509.94, 1440.06, 527.74, 1451.2, 1.17, 14.77, 1, 3, 2, 4, 0, 0], [509.94, 1475.32, 529.55, 1485.83, 0.17, 13.87, 1, 4, 2, 4, [[509.94, 1475.32, 529.55, 1485.83, 0.17, 4.27], [509.94, 1475.32, 529.55, 1485.83, 4.27, 13.87]], 0], [509.94, 1500.44, 529.43, 1511.94, 0.17, 14.17, 1, 4, 2, 4, [[509.94, 1500.44, 529.43, 1511.94, 0.17, 4.27], [509.94, 1500.44, 529.43, 1511.94, 4.27, 14.17]], 0], [509.94, 1512.06, 529.55, 1528.76, 0.17, 10.87, 1, 4, 3, 3, [[509.94, 1512.06, 529.55, 1528.76, 0.17, 4.27], [509.94, 1512.06, 529.55, 1528.76, 4.27, 10.87]], 0], [509.94, 1551.24, 519.93, 1568.54, 0.17, 14.47, 1, 2, 3, 4, [[509.94, 1551.24, 519.93, 1568.54, 0.17, 4.27], [509.94, 1551.24, 519.93, 1568.54, 4.27, 14.47]], 0], [509.94, 1612.2, 520.55, 1630.06, 1.17, 7.57, 1, 2, 3, 2, 0, 0], [511.23, 951.33, 539.71, 984.25, 0.17, 41.95, 3, 5, 6, 12, [[511.23, 951.33, 539.71, 984.25, 0.17, 5.4], [511.51, 951.66, 539.42, 983.92, 5.4, 41.95]], 0], [511.23, 985.05, 539.71, 1007.18, 0.17, 47.45, 3, 5, 4, 14, [[511.23, 985.05, 539.71, 1007.18, 0.17, 5.4], [511.51, 985.27, 539.42, 1006.96, 5.4, 47.45]], 0], [511.23, 1007.98, 539.71, 1039.85, 0.17, 56.12, 3, 5, 6, 16, [[511.23, 1007.98, 539.71, 1039.85, 0.17, 5.4], [511.51, 1008.3, 539.42, 1039.53, 5.4, 56.12]], 0], [511.23, 1040.15, 539.71, 1067.68, 0.17, 105.41, 3, 5, 5, 31, [[511.23, 1040.15, 539.71, 1067.68, 0.17, 6], [513.51, 1045.38, 537.43, 1062.45, 6, 105.41]], 0], [511.23, 1068.48, 539.71, 1099.16, 0.17, 49.12, 3, 5, 6, 14, [[511.23, 1068.48, 539.71, 1099.16, 0.17, 5.5], [512.08, 1069.71, 538.85, 1097.94, 5.5, 14.74], [516.07, 1074.31, 534.87, 1093.33, 14.74, 44.21], [518.35, 1076.77, 532.59, 1090.88, 44.21, 49.12]], 0], [511.23, 1099.96, 539.71, 1128.67, 0.17, 63.25, 3, 5, 5, 19, [[511.23, 1099.96, 539.71, 1128.67, 0.17, 5.4], [511.51, 1100.25, 539.42, 1128.38, 5.4, 63.25]], 0], [511.23, 1151.33, 539.71, 1180.52, 0.17, 49.32, 3, 5, 5, 14, [[511.23, 1151.33, 539.71, 1180.52, 0.17, 5.4], [511.51, 1151.62, 539.42, 1180.23, 5.4, 49.32]], 0], [511.23, 1181.32, 539.71, 1208.95, 0.17, 93.25, 3, 5, 5, 27, [[511.23, 1181.32, 539.71, 1208.95, 0.17, 5], [511.23, 1181.32, 539.71, 1208.95, 5, 13.3], [514.93, 1184.91, 536, 1205.36, 13.3, 67.14], [515.77, 1186.34, 530.95, 1203.93, 67.14, 93.25]], 0], [511.23, 1209.75, 539.71, 1239.85, 0.17, 86.2, 2, 5, 5, 25, [[511.23, 1209.75, 539.71, 1239.85, 0.17, 6], [514.93, 1215.47, 536, 1234.13, 6, 86.2]], 0], [511.23, 1240.15, 539.71, 1267.91, 0.17, 70.11, 3, 5, 5, 21, [[511.23, 1240.15, 539.71, 1267.91, 0.17, 5.5], [512.08, 1241.26, 538.85, 1266.8, 5.5, 21.03], [516.07, 1245.43, 534.87, 1262.64, 21.03, 63.1], [518.35, 1247.65, 532.59, 1260.42, 63.1, 70.11]], 0], [511.23, 1268.71, 539.71, 1299.56, 0.17, 94.14, 3, 5, 6, 28, [[511.23, 1268.71, 539.71, 1299.56, 0.17, 6], [513.51, 1274.57, 537.43, 1293.7, 6, 94.14]], 0], [511.23, 1300.36, 539.71, 1329.97, 0.17, 105.67, 3, 5, 5, 31, [[511.23, 1300.36, 539.71, 1329.97, 0.17, 6], [513.51, 1305.99, 537.43, 1324.34, 6, 105.67]], 0], [520.05, 1551.24, 534.18, 1570.81, 1.17, 10.77, 2, 3, 4, 3, 0, 0], [520.61, 1612.12, 526.61, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [526.61, 1612.12, 532.61, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [532.61, 1612.12, 538.61, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [534.3, 1551.24, 543.41, 1570.13, 0.17, 14.47, 1, 2, 3, 4, [[534.3, 1551.24, 543.41, 1570.13, 0.17, 4.27], [534.3, 1551.24, 543.41, 1570.13, 4.27, 14.47]], 0], [538.61, 1612.12, 544.61, 1630.12, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [543.47, 1551.18, 549.47, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [544.67, 1611.02, 558.59, 1630.06, 0.17, 11.07, 1, 3, 3, 3, [[544.67, 1611.02, 558.59, 1630.06, 0.17, 4.27], [544.67, 1611.02, 558.59, 1630.06, 4.27, 11.07]], 0], [545.81, 951.33, 588.67, 980.83, 0.17, 60.67, 2, 8, 5, 18, [[545.81, 951.33, 588.67, 980.83, 0.17, 6], [551.38, 956.93, 583.1, 975.22, 6, 60.67]], 0], [545.81, 1211.73, 588.67, 1239.85, 0.17, 24.07, 1, 8, 5, 7, [[545.81, 1211.73, 588.67, 1239.85, 0.17, 4.27], [545.81, 1211.73, 588.67, 1239.85, 4.27, 24.07]], 0], [545.81, 1301.43, 588.67, 1329.97, 0.17, 62.09, 3, 8, 5, 18, [[545.81, 1301.43, 588.67, 1329.97, 0.17, 5.4], [546.23, 1301.72, 588.24, 1329.68, 5.4, 62.09]], 0], [545.98, 981.38, 588.5, 1040, 0.17, 96, 3, 8, 11, 28, [[545.98, 981.38, 588.5, 1040, 0.17, 5.5], [547.26, 983.72, 587.22, 1037.66, 5.5, 28.8], [553.21, 992.52, 581.27, 1028.86, 28.8, 86.4], [556.61, 997.21, 577.87, 1024.17, 86.4, 96]], 0], [545.98, 1040.67, 588.5, 1128.15, 0.17, 164, 3, 8, 12, 34, [[545.98, 1040.67, 588.5, 1128.15, 0.17, 6], [552.78, 1058.16, 581.69, 1110.66, 6, 164]], 0], [549.47, 1551.18, 555.47, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [555.47, 1551.18, 561.47, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [558.71, 1612.52, 568.99, 1630.06, 0.17, 14.17, 1, 2, 3, 4, [[558.71, 1612.52, 568.99, 1630.06, 0.17, 4.27], [558.71, 1612.52, 568.99, 1630.06, 4.27, 14.17]], 0], [561.47, 1551.18, 567.47, 1569.18, 1.4, 11.3, 1, 1, 3, 3, 0, 0], [567.53, 1551.24, 580.1, 1568.67, 0.17, 10.87, 1, 2, 3, 3, [[567.53, 1551.24, 580.1, 1568.67, 0.17, 4.27], [567.53, 1551.24, 580.1, 1568.67, 4.27, 10.87]], 0], [569.11, 1611.93, 579.95, 1630.06, 0.17, 10.67, 1, 2, 3, 3, [[569.11, 1611.93, 579.95, 1630.06, 0.17, 4.27], [569.11, 1611.93, 579.95, 1630.06, 4.27, 10.67]], 0], [569.56, 1501.24, 588.76, 1512.51, 0.17, 17.47, 1, 3, 2, 5, [[569.56, 1501.24, 588.76, 1512.51, 0.17, 4.27], [569.56, 1501.24, 588.76, 1512.51, 4.27, 17.47]], 0], [569.61, 1460.37, 588.76, 1472.57, 0.17, 10.67, 1, 3, 2, 3, [[569.61, 1460.37, 588.76, 1472.57, 0.17, 4.27], [569.61, 1460.37, 588.76, 1472.57, 4.27, 10.67]], 0], [569.95, 1449.13, 588.76, 1460.25, 1.17, 13.97, 1, 3, 2, 4, 0, 0], [570.04, 1421.54, 588.76, 1432.45, 0.17, 10.87, 1, 3, 2, 3, [[570.04, 1421.54, 588.76, 1432.45, 0.17, 4.27], [570.04, 1421.54, 588.76, 1432.45, 4.27, 10.87]], 0], [570.23, 1512.63, 588.76, 1528.76, 0.17, 13.87, 1, 3, 3, 4, [[570.23, 1512.63, 588.76, 1528.76, 0.17, 4.27], [570.23, 1512.63, 588.76, 1528.76, 4.27, 13.87]], 0], [570.3, 1373.94, 588.76, 1383.42, 0.17, 14.17, 1, 3, 2, 4, [[570.3, 1373.94, 588.76, 1383.42, 0.17, 4.27], [570.3, 1373.94, 588.76, 1383.42, 4.27, 14.17]], 0], [570.57, 1472.69, 588.76, 1486.8, 1.17, 10.77, 1, 3, 3, 3, 0, 0], [570.82, 1349.88, 588.82, 1355.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1355.88, 588.82, 1361.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1361.88, 588.82, 1367.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1367.88, 588.82, 1373.88, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1383.48, 588.82, 1389.48, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1389.48, 588.82, 1395.48, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1395.48, 588.82, 1401.48, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [570.82, 1401.48, 588.82, 1407.48, 1.4, 11.3, 1, 3, 1, 3, 0, 0], [571.08, 1440.06, 588.76, 1449.01, 0.17, 11.07, 1, 3, 2, 3, [[571.08, 1440.06, 588.76, 1449.01, 0.17, 4.27], [571.08, 1440.06, 588.76, 1449.01, 4.27, 11.07]], 0], [580.07, 1611.14, 588.76, 1630.06, 1.17, 11.07, 1, 2, 3, 3, 0, 0], [580.22, 1551.24, 588.76, 1570.12, 0.17, 20.27, 2, 2, 3, 6, [[580.22, 1551.24, 588.76, 1570.12, 0.17, 4.27], [580.22, 1551.24, 588.76, 1570.12, 4.27, 20.27]], 0], [637, 1227, 659, 1273, 0.16, 7, 3, 4, 8, 2, 0, 0], [640.5, 1784.9, 649.5, 1789.9, 0.25, 7.6, 1, 2, 1, 2, [[640.5, 1784.9, 649.5, 1789.9, 0.25, 4.4], [643, 1785.4, 647, 1789.4, 4.9, 7.6]], 0], [693.5, 1329, 700.5, 1336, 0.18, 15, 1, 1, 1, 4, 0, 0], [693.5, 1344, 700.5, 1351, 0.18, 15, 1, 1, 1, 4, 0, 0], [712, 1332, 756, 1348, 0.18, 8, 1, 8, 3, 2, 0, 0], [766, 1325.15, 770, 1327.85, 0.15, 2.65, 4, 1, 1, 1, 0, 0], [772, 1332.5, 836, 1347.5, 0.18, 6.4, 1, 12, 3, 2, 0, 0], [838, 1352.15, 842, 1354.85, 0.15, 2.65, 4, 1, 1, 1, 0, 0], [839.4, 1625.7, 843.4, 1628.7, 0.5, 3.1, 0, 1, 1, 1, 0, 0], [843.5, 1619.5, 848.5, 1624.5, 1, 25, 2, 1, 1, 7, 0, 0], [846, 1332, 886, 1348, 0, 8, 1, 7, 3, 2, 0, 0], [891, 1325.15, 895, 1327.85, 0.15, 2.65, 4, 1, 1, 1, 0, 0], [898, 1352.15, 902, 1354.85, 0.15, 2.65, 4, 1, 1, 1, 0, 0], [948, 1317.65, 952, 1320.35, 0.15, 2.65, 4, 1, 1, 1, 0, 0], [976, 1359.65, 980, 1362.35, 0.15, 2.65, 4, 1, 1, 1, 0, 0], [989, 1325, 1011, 1355, 0.18, 7.5, 1, 4, 5, 2, 0, 0], [1010.2, 1324.2, 1041.8, 1355.8, 0, 9.6, 1, 6, 6, 3, [[1014.5, 1324.2, 1037.5, 1355.8, 0, 9.6], [1010.2, 1328.5, 1041.8, 1351.5, 0, 9.6]], 0]];
var PUMPS = [[-108.96, 992]];

// src/net/ruin.js
var MATERIAL = [
  { name: "wood", glass: 2, wall: 28, bay: 130, t: 0.09, sf: 1.75 },
  { name: "brick", glass: 3, wall: 150, bay: 520, t: 0.24, sf: 1.6 },
  { name: "concrete", glass: 3, wall: 340, bay: 1500, t: 0.32, sf: 1.7 },
  { name: "steel", glass: 3, wall: 70, bay: 2500, t: 0.2, sf: 1.85 },
  { name: "metal", glass: 3, wall: 55, bay: 240, t: 0.06, sf: 2 }
];
var HIT = { shot: [0.25, 0.6], car: [1.3, 3], truck: [1.6, 5], bus: [2.1, 8], tank: [2, 6], cannon: [2.6, 11], rocket: [2.4, 10], seeker: [3.4, 13], bomb: [8, 34], plane: [4.5, 16], jet: [11, 60], debris: [5.5, 16], fuel: [9, 45] };
var SIDE = [[-1, 0], [1, 0], [0, -1], [0, 1]];
var TICK = 0.1;
var clamp5 = (v, a, b) => v < a ? a : v > b ? b : v;
var len = (x, z2) => Math.sqrt(x * x + z2 * z2);
var KNOWN = /* @__PURE__ */ new Map();
function frame(id) {
  let b = KNOWN.get(id);
  if (b) return b;
  const r = TAB[id];
  if (!r) return null;
  const [x02, z0, x12, z1, y0, y1, m, nx, nz, nf, parts, fuel] = r;
  b = { id, x0: x02, z0, x1: x12, z1, y0, y1, m, M: MATERIAL[m], nx, nz, nf, fuel, dx: (x12 - x02) / nx, dz: (z1 - z0) / nz, dy: (y1 - y0) / nf, n: nx * nz * nf, x: (x02 + x12) / 2, z: (z0 + z1) / 2, h: y1 - y0 };
  const S2 = b.in = new Uint8Array(b.n);
  let n = 0;
  for (let f = 0; f < nf; f++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const x = x02 + (i + 0.5) * b.dx, z2 = z0 + (k + 0.5) * b.dz, y = y0 + (f + 0.5) * b.dy;
    if (!parts || parts.some((p) => x > p[0] - 0.3 && x < p[2] + 0.3 && z2 > p[1] - 0.3 && z2 < p[3] + 0.3 && y > p[4] - 0.3 && y < p[5] + 0.3)) {
      S2[(f * nz + k) * nx + i] = 1;
      n++;
    }
  }
  if (!n) S2.fill(1);
  b.cells = n || b.n;
  b.w = b.dx * b.dy * b.dz * b.M.t;
  b.load0 = new Float32Array(b.n);
  spread(b, S2, null, b.load0);
  b.side = [b.dz > 4 ? 2 : 1, b.dz > 4 ? 2 : 1, b.dx > 4 ? 2 : 1, b.dx > 4 ? 2 : 1];
  KNOWN.set(id, b);
  return b;
}
function spread(b, on2, hang, L) {
  const { nx, nz, nf, w } = b, A2 = nx * nz;
  L.fill(0);
  for (let f = nf - 1; f >= 0; f--) for (let a = 0; a < A2; a++) {
    const c = f * A2 + a;
    if (!on2[c]) continue;
    const t = L[c] += w;
    if (!f) continue;
    const u = c - A2;
    if (on2[u]) {
      L[u] += t;
      continue;
    }
    if (hang === null && !b.in[u]) {
      continue;
    }
    const i = a % nx, k = a / nx | 0;
    let W = 0;
    const T = [];
    for (let dk = -2; dk <= 2; dk++) for (let di = -2; di <= 2; di++) {
      const ii = i + di, kk = k + dk;
      if (!di && !dk || ii < 0 || kk < 0 || ii >= nx || kk >= nz) continue;
      const s = Math.abs(di) + Math.abs(dk);
      if (s > 2) continue;
      const e = f * A2 + kk * nx + ii;
      if (!on2[e] || !on2[e - A2]) continue;
      if (s === 2) {
        const m1 = f * A2 + k * nx + ii, m2 = f * A2 + kk * nx + i, m3 = f * A2 + (k + (dk >> 1)) * nx + i + (di >> 1);
        if (!(di && dk ? on2[m1] || on2[m2] : on2[m3])) continue;
      }
      const g = 1 / (s * s);
      W += g;
      T.push(e - A2, g);
    }
    if (!W) {
      if (hang) hang.push(c);
      continue;
    }
    for (let q = 0; q < T.length; q += 2) L[T[q]] += t * T[q + 1] / W;
  }
}
var cellAt = (b, x, y, z2) => {
  const i = clamp5(Math.floor((x - b.x0) / b.dx), 0, b.nx - 1), k = clamp5(Math.floor((z2 - b.z0) / b.dz), 0, b.nz - 1), f = clamp5(Math.floor((y - b.y0) / b.dy), 0, b.nf - 1);
  return (f * b.nz + k) * b.nx + i;
};
var where = (b, c) => {
  const A2 = b.nx * b.nz, f = c / A2 | 0, a = c % A2;
  return [b.x0 + (a % b.nx + 0.5) * b.dx, b.y0 + (f + 0.5) * b.dy, b.z0 + ((a / b.nx | 0) + 0.5) * b.dz];
};
var outside = (b, c, s) => {
  const A2 = b.nx * b.nz, a = c % A2, i = a % b.nx + SIDE[s][0], k = (a / b.nx | 0) + SIDE[s][1];
  return i < 0 || k < 0 || i >= b.nx || k >= b.nz || !b.in[c - a + k * b.nx + i];
};
var wallAt = (b, p) => {
  const c = p >> 3, s = p >> 1 & 3, h = p & 1, q = where(b, c), n = b.side[s], o = n > 1 ? h ? 0.25 : -0.25 : 0;
  return s < 2 ? [q[0] + SIDE[s][0] * b.dx / 2, q[1], q[2] + o * b.dz] : [q[0] + o * b.dx, q[1], q[2] + SIDE[s][1] * b.dz / 2];
};
var GRID = 60;
var near = /* @__PURE__ */ new Map();
for (let id = 0; id < TAB.length; id++) {
  const r = TAB[id];
  for (let i = Math.floor(r[0] / GRID); i <= Math.floor(r[2] / GRID); i++) for (let j = Math.floor(r[1] / GRID); j <= Math.floor(r[3] / GRID); j++) {
    const k = i * 10007 + j;
    let l = near.get(k);
    if (!l) near.set(k, l = []);
    l.push(id);
  }
}
function around(x, z2, r) {
  const out = /* @__PURE__ */ new Set();
  for (let i = Math.floor((x - r) / GRID); i <= Math.floor((x + r) / GRID); i++) for (let j = Math.floor((z2 - r) / GRID); j <= Math.floor((z2 + r) / GRID); j++) for (const id of near.get(i * 10007 + j) || []) {
    const t = TAB[id], dx = Math.max(t[0] - x, 0, x - t[2]), dz = Math.max(t[1] - z2, 0, z2 - t[3]);
    if (dx * dx + dz * dz <= r * r) out.add(id);
  }
  return [...out];
}
var Ruins = class {
  /** tell(m): one thing that happened. { t: 'cut', b, c: [bays gone], p: [wall piece, state, ...] } { t: 'warn', b } { t: 'fall', b, ... } { t: 'crash', ... } { t: 'fuel', ... } */
  constructor(tell) {
    this.tell = tell;
    this.S = /* @__PURE__ */ new Map();
    this.falls = [];
    this.piles = [];
    this.flat = [];
    this.n = 0;
    this.t = 0;
    this.idle = 1;
  }
  state(id) {
    let s = this.S.get(id);
    if (s) return s;
    const b = frame(id);
    if (!b) return null;
    s = { b, on: b.in.slice(), hp: new Float32Array(b.n).fill(1), wall: /* @__PURE__ */ new Map(), busy: 0, warn: 0, depth: 0, L: new Float32Array(b.n), left: b.cells };
    this.S.set(id, s);
    return s;
  }
  /** energy in kJ let loose at a point. d: the way it was going */
  hit(x, y, z2, kind, E, d = [0, 0, 0], depth = 0, only = null) {
    const [R, G] = HIT[kind];
    let any = false;
    for (const id of only !== null ? [only] : around(x, z2, Math.max(R, G * 0.7) + 0.6)) {
      const b = frame(id);
      if (y > b.y1 + R || y < b.y0 - R - 1) continue;
      const s = this.state(id);
      if (!s.left) continue;
      s.at = this.t;
      const M = b.M, cut = [], pan = [];
      let e = E;
      if (depth) s.depth = Math.max(s.depth, depth);
      const P = [];
      {
        const c0 = cellAt(b, x - G, y - G, z2 - G), c1 = cellAt(b, x + G, y + G, z2 + G), A2 = b.nx * b.nz, i0 = c0 % b.nx, i1 = c1 % b.nx, k0 = c0 % A2 / b.nx | 0, k1 = c1 % A2 / b.nx | 0, f0 = c0 / A2 | 0, f1 = c1 / A2 | 0;
        for (let f = f0; f <= f1; f++) for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
          if (i > i0 + 1 && i < i1 - 1 && k > k0 + 1 && k < k1 - 1 && i > 0 && k > 0 && i < b.nx - 1 && k < b.nz - 1) continue;
          const c = (f * b.nz + k) * b.nx + i;
          if (!s.on[c]) continue;
          for (let q = 0; q < 4; q++) {
            if (!outside(b, c, q)) continue;
            for (let h = 0; h < b.side[q]; h++) {
              const p = c * 8 + q * 2 + h, w = wallAt(b, p), lx = q < 2 ? 0 : b.dx / b.side[q] / 2, lz = q < 2 ? b.dz / b.side[q] / 2 : 0, dx = Math.max(0, Math.abs(x - w[0]) - lx), dy = Math.max(0, Math.abs(y - w[1]) - b.dy / 2), dz = Math.max(0, Math.abs(z2 - w[2]) - lz), D = Math.sqrt(dx * dx + dy * dy + dz * dz);
              if (D < G) P.push([D, p]);
            }
          }
        }
      }
      P.sort((a, q) => a[0] - q[0] || a[1] - q[1]);
      let first = true;
      for (const [D, p] of P) {
        let w = s.wall.get(p);
        if (w && w.s > 2) continue;
        w ||= { hp: 1, s: 0 };
        const was = w.s;
        if (D < R || first && D < R + 0.8) {
          const k = first ? 1 : 1 - 0.55 * D / (R + 0.01), use = Math.min(e * (kind === "shot" || first ? 1 : 0.8), M.wall * w.hp / k);
          w.hp -= use * k / M.wall;
          if (kind !== "shot") e -= use;
          if (w.hp <= 0.08) w.s = 3;
          else if (w.hp < 0.62) w.s = Math.max(w.s, 2);
        }
        if (w.s < 1 && E * 0.5 > M.glass && (D < R + 0.4 || D < G * (0.35 + 0.65 * ((p * 7919 >>> 0) % 97 / 97)))) w.s = 1;
        first = false;
        if (w.hp < 1 || w.s) s.wall.set(p, w);
        if (w.s !== was) pan.push(p, w.s);
      }
      if (kind !== "shot" && e > M.bay * 0.02) {
        const Q = [], c0 = cellAt(b, x - R - b.dx, y - R, z2 - R - b.dz), c1 = cellAt(b, x + R + b.dx, y + R, z2 + R + b.dz), A2 = b.nx * b.nz;
        for (let f = c0 / A2 | 0; f <= (c1 / A2 | 0); f++) for (let k = c0 % A2 / b.nx | 0; k <= (c1 % A2 / b.nx | 0); k++) for (let i = c0 % b.nx; i <= c1 % b.nx; i++) {
          const c = (f * b.nz + k) * b.nx + i;
          if (!s.on[c]) continue;
          const w = where(b, c), dx = Math.max(0, Math.abs(x + d[0] * 1.5 - w[0]) - b.dx / 2), dy = Math.max(0, Math.abs(y - w[1]) - b.dy / 2), dz = Math.max(0, Math.abs(z2 + d[2] * 1.5 - w[2]) - b.dz / 2), D = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (D < R + 0.5) Q.push([D + Math.sqrt((x - w[0]) ** 2 + (y - w[1]) ** 2 + (z2 - w[2]) ** 2) * 0.01, c]);
        }
        Q.sort((a, q) => a[0] - q[0] || a[1] - q[1]);
        for (const [, c] of Q) {
          if (e < M.bay * 0.01) break;
          const use = Math.min(e * (Q.length > 1 ? 0.62 : 1), M.bay * s.hp[c]);
          s.hp[c] -= use / M.bay;
          e -= use;
          if (s.hp[c] < 0.04) {
            this.kill(s, c);
            cut.push(c);
          }
        }
      }
      if (cut.length || pan.length) {
        any = true;
        this.tell({ t: "cut", b: id, c: cut, p: pan, k: kind, x: +x.toFixed(1), y: +y.toFixed(1), z: +z2.toFixed(1) });
      }
      if (cut.length || kind !== "shot") s.busy = Math.max(s.busy, 1);
      if (b.fuel && kind !== "shot" && E > 250 && !s.blown && y < 7) {
        s.blown = 1;
        this.later(0.5, () => {
          this.tell({ t: "fuel", x: b.x, y: 2, z: b.z });
          this.hit(b.x, 2, b.z, "fuel", 26e3, [0, 0, 0], depth + 1);
        });
      }
    }
    if (any) this.idle = 0;
    return any;
  }
  kill(s, c) {
    s.on[c] = 0;
    s.hp[c] = 0;
    s.left--;
    for (let q = 0; q < 8; q++) s.wall.delete(c * 8 + q);
  }
  later(dt, fn) {
    (this.Q ||= []).push([this.t + dt, fn]);
    this.idle = 0;
  }
  /** called ten times a second. Only buildings that were just hurt cost anything */
  step() {
    this.t += TICK;
    if (this.Q?.length) {
      const due = this.Q.filter((q) => q[0] <= this.t);
      if (due.length) {
        this.Q = this.Q.filter((q) => q[0] > this.t);
        for (const q of due) q[1]();
      }
    }
    if (this.idle) return;
    let any = !!this.Q?.length;
    for (const [id, s] of this.S) {
      if (!s.busy) continue;
      any = true;
      if (s.wait > this.t) continue;
      s.wait = this.t + 0.3;
      this.settle(id, s);
    }
    if (!any) this.idle = 1;
  }
  settle(id, s) {
    const b = s.b, A2 = b.nx * b.nz, M = b.M, hang = [];
    if (!s.left) {
      s.busy = 0;
      return;
    }
    spread(b, s.on, hang, s.L);
    let worst = 0, over = [];
    for (let c = 0; c < b.n; c++) {
      if (!s.on[c]) continue;
      const cap = (b.load0[c] * M.sf + b.w * 1.2) * Math.max(0.05, s.hp[c]), q = s.L[c] / cap;
      if (q > worst) worst = q;
      if (q > 1) over.push([q, c]);
    }
    let fail = null, W = 0, mx = 0, mz = 0;
    const need = [];
    for (let f = b.nf - 1; f >= 0; f--) {
      let cap = 0, sx = 0, sz = 0, n = 0, full = 0;
      for (let a = 0; a < A2; a++) {
        const c = f * A2 + a;
        if (b.in[c]) full++;
        if (!s.on[c]) continue;
        const x = a % b.nx + 0.5, z2 = (a / b.nx | 0) + 0.5;
        W += b.w;
        mx += x * b.w;
        mz += z2 * b.w;
        const k = (b.load0[c] * M.sf + b.w * 1.2) * s.hp[c];
        cap += k;
        sx += x * k;
        sz += z2 * k;
        n++;
      }
      if (W && full) need[f] = { f, W, mx: mx / W, mz: mz / W, cap, sx: cap ? sx / cap : 0, sz: cap ? sz / cap : 0, n, full };
    }
    for (let f = 0; f < b.nf; f++) {
      const q = need[f];
      if (!q || q.n === q.full && q.cap > q.W * 1.3) continue;
      const ox = (q.mx - q.sx) * b.dx, oz = (q.mz - q.sz) * b.dz, off = len(ox, oz), lim = 0.3 * Math.min(b.nx * b.dx, b.nz * b.dz), up = q.W > b.w * 1.5, edge = q.cap ? q.W / q.cap * (1 + 6 * Math.abs(ox) / (b.nx * b.dx) + 6 * Math.abs(oz) / (b.nz * b.dz)) : 9;
      if (up && (q.cap < q.W * 1.02 || q.n < q.full && b.h > 14 && edge > 1 || q.n < q.full * 0.72 && off > lim || q.n < q.full * 0.34)) {
        fail = { ...q, ox, oz, off };
        break;
      }
    }
    if (fail) {
      if (!s.warn) {
        s.warn = this.t;
        s.dread = clamp5(1.2 + b.h * 0.022, 1.4, 4.5);
        this.tell({ t: "warn", b: id, f: fail.f, s: +s.dread.toFixed(1) });
      }
      if (this.t - s.warn < s.dread) return;
      s.warn = 0;
      return this.collapse(id, s, fail);
    }
    const drop = new Set(hang);
    if (over.length) {
      if (!s.warn && b.h > 9) {
        s.warn = this.t;
        this.tell({ t: "warn", b: id, f: over[0][1] / A2 | 0, s: 1 });
      }
      if (this.t - s.warn > 0.9 || b.h <= 9) {
        over.sort((a, q) => q[0] - a[0] || a[1] - q[1]);
        for (const [, c] of over.slice(0, Math.max(1, Math.ceil(over.length * 0.4)))) drop.add(c);
      }
    } else s.warn = 0;
    if (drop.size) {
      const L = [...drop];
      for (const c of L) if (s.on[c]) this.kill(s, c);
      this.tell({ t: "drop", b: id, c: L, f: 1 });
      const w = where(b, L[0]);
      this.pile(b, w[0], w[2], Math.min(8, 1.5 + L.length * 0.5), Math.min(8, 1.5 + L.length * 0.5), Math.min(1.6, 0.25 + L.length * 0.06));
      s.busy = 1;
    } else if (!over.length) s.busy = 0;
  }
  /** the section above floor q.f comes down. How depends on where the support went */
  collapse(id, s, q) {
    const b = s.b, A2 = b.nx * b.nz, H = b.y1 - (b.y0 + q.f * b.dy), yb = b.y0 + q.f * b.dy;
    let top = q.f;
    for (let c = b.n - 1; c >= 0; c--) if (s.on[c]) {
      top = c / A2 | 0;
      break;
    }
    const h = (top + 1 - q.f) * b.dy, wide = Math.min(b.nx * b.dx, b.nz * b.dz), lean = q.off / wide, high = q.f / b.nf;
    let kind = h < 5 || h < wide * 0.45 ? "pancake" : lean > 0.07 && h > wide * 0.5 ? high > 0.5 ? "top" : "tip" : "pancake";
    let dx = 1, dz = 0;
    if (q.off > 0.01) {
      dx = q.ox / q.off;
      dz = q.oz / q.off;
    }
    void H;
    let n = 0;
    const base = q.f * A2;
    for (let c = base; c < b.n; c++) if (s.on[c]) n++;
    const tons = n * b.w;
    if (Math.min(Math.abs(dx), Math.abs(dz)) < 0.5) {
      dx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0;
      dz = dx ? 0 : Math.sign(dz) || 1;
    }
    const half = Math.abs(dx) * (b.x1 - b.x0) / 2 + Math.abs(dz) * (b.z1 - b.z0) / 2, across = Math.abs(dz) * (b.x1 - b.x0) + Math.abs(dx) * (b.z1 - b.z0), hx = b.x + dx * half, hz = b.z + dz * half;
    let met = [], stop = null, end = 1.5708;
    if (kind !== "pancake") {
      for (const o of around(b.x + dx * h * 0.55, b.z + dz * h * 0.55, h * 0.62 + across)) {
        if (o === id) continue;
        const t = frame(o), S2 = this.S.get(o);
        if (S2 && !S2.left) continue;
        let t1 = 1e9, t0 = -1e9, v0 = 1e9, v1 = -1e9;
        for (const [x, z2] of [[t.x0, t.z0], [t.x1, t.z0], [t.x0, t.z1], [t.x1, t.z1]]) {
          const u = (x - hx) * dx + (z2 - hz) * dz, v = -(x - hx) * dz + (z2 - hz) * dx;
          t1 = Math.min(t1, u);
          t0 = Math.max(t0, u);
          v0 = Math.min(v0, v);
          v1 = Math.max(v1, v);
        }
        const lap = Math.min(across / 2, v1) - Math.max(-across / 2, v0);
        if (t0 < 1 || t1 < -4 || t1 > h || lap < Math.min(2, across * 0.3)) continue;
        const near2 = Math.max(0.5, t1);
        let ty = 0;
        if (S2) {
          for (let c = t.n - 1; c >= 0; c--) if (S2.on[c]) {
            ty = t.y0 + ((c / (t.nx * t.nz) | 0) + 1) * t.dy;
            break;
          }
        } else ty = t.y1;
        const rise = ty - yb;
        const ang = rise > 0 ? Math.atan2(near2, rise) : 1.5708 + Math.atan2(-rise, near2);
        if (rise > 0 && len(near2, rise) > h + 1) continue;
        met.push({ o, t, near: near2, far: t0, ang, lap, ty, v: (Math.max(v0, -across / 2) + Math.min(v1, across / 2)) / 2, big: t.cells * t.w });
      }
      met.sort((a, q2) => a.ang - q2.ang || a.o - q2.o);
      stop = met.find((e) => e.big > tons * 0.22 && e.ang < 1.45) || null;
      end = stop ? stop.ang : 1.5708 + (yb > 3 ? Math.min(0.5, Math.atan2(yb, h)) : 0);
      if (end < 0.16) kind = "pancake";
    }
    const no2 = ++this.n, T = kind === "pancake" ? Math.sqrt(2 * h / 6.4) + 0.4 : timeTo(h, end);
    this.tell({ t: "fall", b: id, n: no2, k: kind, f: q.f, d: [+dx.toFixed(3), +dz.toFixed(3)], h: +h.toFixed(1), T: +T.toFixed(2), a: +end.toFixed(3) });
    for (let c = base; c < b.n; c++) if (s.on[c]) this.kill(s, c);
    s.busy = 1;
    s.at = this.t;
    s.depth++;
    const D = s.depth;
    if (kind === "pancake") {
      this.later(T, () => {
        s.at = this.t;
        this.under(no2, kind, id, [b.x, b.z, (b.x1 - b.x0) / 2 + 3, (b.z1 - b.z0) / 2 + 3, 0]);
        this.pile(b, b.x, b.z, (b.x1 - b.x0) / 2 + 2.5, (b.z1 - b.z0) / 2 + 2.5, clamp5(h * 0.1, 0.5, 7));
        if (D < 7) {
          for (const o of around(b.x, b.z, len(b.x1 - b.x0, b.z1 - b.z0) / 2 + 5)) if (o !== id) {
            const t = frame(o), px2 = clamp5(b.x, t.x0, t.x1), pz2 = clamp5(b.z, t.z0, t.z1);
            this.hit(px2, clamp5(h * 0.16, 1.5, t.y1 - 1), pz2, "debris", clamp5(tons * 0.12, 60, 5200), [0, 0, 0], D, o);
          }
        }
        if (q.f > 0) this.crushBelow(id, s, q.f, tons);
      });
      return;
    }
    const Tc = T;
    let left = clamp5(tons * 1.1 * h * (1 - Math.cos(end)) * 0.5, 80, 6e5);
    for (const e of met) {
      if (stop && e.ang > stop.ang + 0.5) {
        left *= 0.45;
        if (left < 200) break;
      }
      const E = Math.min(left * (e === stop ? 0.8 : 0.45), e.t.cells * e.t.M.bay * 0.5);
      left -= E * 0.6;
      const at2 = timeTo(h, Math.min(e.ang, end)) + (e.ang > end ? 0.7 : 0), y = clamp5(e.ty - 1.5, 1, e.ty), px2 = hx + dx * (e.near + 0.5) - dz * e.v, pz2 = hz + dz * (e.near + 0.5) + dx * e.v;
      if (D < 7) this.later(at2, () => {
        const n2 = Math.max(1, Math.min(4, Math.round(e.lap / 7)));
        for (let i = 0; i < n2; i++) {
          const v = n2 > 1 ? (i / (n2 - 1) - 0.5) * e.lap * 0.8 : 0;
          const k = e.ty > 12 ? 3 : 1;
          for (let j = 0; j < k; j++) this.hit(px2 - dz * v, y * [1, 0.6, 0.25][j], pz2 + dx * v, "debris", E / n2 / k, [dx, -0.3, dz], D, e.o);
        }
      });
    }
    this.later(Tc, () => {
      s.at = this.t;
      const far = stop ? stop.near : h * 0.92;
      this.under(no2, kind, id, [hx + dx * far / 2, hz + dz * far / 2, Math.max(2, far / 2), across / 2, Math.atan2(-dz, dx)]);
      const n2 = Math.max(1, Math.round(far / 14)), y = clamp5(h * 0.045 + across * 0.03, 0.5, 6);
      for (let i = 0; i < n2; i++) {
        const u = (i + 0.5) / n2 * far;
        this.pile(b, hx + dx * u, hz + dz * u, Math.abs(dx) * far / n2 * 0.55 + Math.abs(dz) * across * 0.5, Math.abs(dz) * far / n2 * 0.55 + Math.abs(dx) * across * 0.5, y * (0.75 + 0.5 * ((i * 37 + no2 * 11) % 10 / 10)));
      }
      this.pile(b, b.x, b.z, (b.x1 - b.x0) / 2, (b.z1 - b.z0) / 2, q.f ? 0 : clamp5(h * 0.02, 0.5, 2));
    });
  }
  /** a falling top hammers on the floors that still stand */
  crushBelow(id, s, f, tons) {
    if (!s.left) return;
    const b = s.b, A2 = b.nx * b.nz, L = [];
    const deep = Math.max(1, Math.min(f, Math.round(tons / Math.max(1, b.w * A2) * 0.5)));
    for (let g = f - 1; g >= f - deep; g--) for (let a = 0; a < A2; a++) {
      const c = g * A2 + a;
      if (s.on[c]) {
        this.kill(s, c);
        L.push(c);
      }
    }
    if (L.length) this.tell({ t: "drop", b: id, c: L });
    s.busy = 1;
  }
  /** the ground that is hit: whatever stands there is flattened, now and for those who join later */
  under(n, k, b, s) {
    s = s.map((v) => +v.toFixed(2));
    this.flat.push([...s, b]);
    if (this.flat.length > 200) this.flat.shift();
    this.tell({ t: "crash", n, k, b, s });
  }
  /** rubble that stays: middle, half length and width, height */
  pile(b, x, z2, a, c, h) {
    if (h < 0.15) return;
    const p = [+x.toFixed(1), +z2.toFixed(1), +a.toFixed(1), +c.toFixed(1), +h.toFixed(2), b.m, ++this.n, b.id];
    this.piles.push(p);
    if (this.piles.length > 260) this.piles.shift();
    this.tell({ t: "pile", p });
  }
  /** everything a newcomer needs: which bays stand, which walls are hurt, where the rubble lies */
  save() {
    const B = [];
    for (const [id, s] of this.S) {
      if (s.left === s.b.cells && !s.wall.size) continue;
      const bits = new Uint8Array(Math.ceil(s.b.n / 8));
      for (let c = 0; c < s.b.n; c++) if (s.on[c]) bits[c >> 3] |= 1 << (c & 7);
      const w = [];
      for (const [p, v] of s.wall) if (v.s) w.push(p, v.s);
      B.push([id, s.left === s.b.cells ? 0 : s.left ? b64(bits) : "-", w]);
    }
    return { B, P: this.piles, F: this.flat };
  }
  /** buildings nobody has touched for so many seconds are whole again. busy(b): somebody is in the way */
  mend(age, busy) {
    const L = [];
    for (const [id, s] of this.S) if (!s.busy && this.t - (s.at || 0) > age && !busy?.(s.b)) {
      this.S.delete(id);
      L.push(id);
    }
    if (!L.length) return;
    this.piles = this.piles.filter((p) => !L.includes(p[7]));
    this.flat = this.flat.filter((p) => !L.includes(p[5]));
    this.tell({ t: "mend", b: L });
  }
  clear() {
    this.S.clear();
    this.falls = [];
    this.piles = [];
    this.flat = [];
    this.Q = [];
    this.idle = 1;
  }
};
function timeTo(h, a) {
  let q = 0.035, w = 0, t = 0;
  const k = 1.5 * 9.81 / Math.max(3, h) * 1.7;
  while (q < a && t < 20) {
    w += k * Math.sin(q) * 0.02;
    q += w * 0.02;
    t += 0.02;
  }
  return t;
}
var b64 = (u) => {
  let s = "";
  for (const v of u) s += String.fromCharCode(v);
  return btoa(s);
};

// server/room.js
var import_node_crypto = require("node:crypto");
var shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (0, import_node_crypto.randomInt)(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
var HOLD_MS = 25e3;
var SILENT_MS = 15e3;
var EMPTY_MS = 5 * 6e4;
var Harbor = class {
  constructor() {
    this.env = { S: { storm: 0 } };
    this.count = 1;
    this.L = { env: this.env, count: 1, boats: ROUTES.map((r, i) => {
      const T = TYPES[r.type], curve = curveOf(r), len2 = curve.getLength();
      return { i, r, T, curve, len: len2, s: len2 * (i * 0.37 % 1), v: T.v * 0.6, yaw: 0, wait: 0, off: 0, next: r.fish[0] * len2, fi: 0, g: {} };
    }) };
    const P = [path2(0), path2(1)];
    this.V = { hold: zones(), boats: FLEET.map((r, i) => {
      const Q = P[r.lake];
      return { i, r, T: KIND[r.kind], R: Q, stops: landingStops(r, Q), on: true, s: r.s * Q.len, v: KIND[r.kind].v * 0.5, wait: 0, next: 0, off: 0, yaw: 0, x: 0, z: 0, t: i * 7 };
    }) };
    for (const b of this.V.boats) {
      at(b);
      const n = b.stops.findIndex((q) => q.s > b.s);
      b.next = n < 0 ? 0 : n;
    }
    this.step(0.05, []);
  }
  step(dt, swim) {
    this.L.count = this.V.count = this.count;
    stepBoats(this.L, dt);
    const n = Math.ceil(this.V.boats.length * this.count);
    this.V.boats.forEach((b, i) => {
      b.on = i < n;
    });
    stepTours(this.V, dt, swim);
  }
  state() {
    const r = (v, k = 100) => Math.round(v * k) / k;
    return [this.L.boats, this.V.boats].map((A2) => A2.map((b) => [r(b.s % (b.len || b.R.len)), r(b.v), r(b.wait > 0 ? b.wait : 0, 10), r(b.off), b.fi ?? b.next, r(typeof b.r.fish !== "undefined" ? b.next : b.gone || 0, 10)]));
  }
};
var Room = class {
  constructor(o) {
    Object.assign(this, { kind: "public", cap: AUTO_CAP, ...o });
    this.players = /* @__PURE__ */ new Map();
    this.races = /* @__PURE__ */ new Map();
    this.fell = /* @__PURE__ */ new Map();
    this.said = [];
    this.ruin = new Ruins((m) => this.said.push(m));
    this.drag = new Strip(this);
    this.banned = new Set(o.banned || []);
    this.made = Date.now();
    this.emptyAt = Date.now();
    this.set = { ...OWNER_START, ...o.set || {} };
    this.hourAt = Date.now();
    this.harbor = new Harbor();
    this.n = 0;
    this.nr = 0;
    this.wkey = "";
    if (this.kind === "auto") this.cap = AUTO_CAP;
  }
  get auto() {
    return this.kind === "auto";
  }
  // ---------- the world ----------
  world(now = Date.now()) {
    if (this.auto) return autoWorld(this.k, now);
    const s = this.set, flow = FLOW[s.clock];
    return { season: s.season, weather: s.weather, hour: ((s.hour + (now - this.hourAt) / 1e3 * flow / 3600) % 24 + 24) % 24, flow, rain: s.rain, snow: s.snow, wind: s.wind, hail: s.hail, change: s.change, boats: s.boats };
  }
  /** how long broken things stay broken, in ms. 0: for ever */
  get mendFor() {
    return this.mendMs ?? MEND[this.auto ? 2 : this.set.mend ?? 2] * 6e4;
  }
  /** what the buildings have to say goes to everybody at once, in one message */
  tellRuin() {
    if (this.said.length) this.all({ t: "ruin", l: this.said.splice(0) });
  }
  /** the whole city as new. Only for the admin account, and the account is the server's word, not the player's */
  rebuild(p) {
    if (!p.admin) {
      p.refused = (p.refused || 0) + 1;
      return p.no("admin");
    }
    this.ruin.clear();
    this.said = [];
    this.fell.clear();
    this.all({ t: "rebuilt" });
  }
  /** damage a player's game says it did to a building. What it may claim depends on what the server knows: which vehicle, how fast, what it has just fired */
  damage(p, m) {
    const now = Date.now(), v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < k);
    if (!p.st || !v3(m.p, 12e3) || !v3(m.d, 1.01) || !(m.e > 0) || typeof m.k !== "string") return;
    const far = Math.hypot(m.p[0] - p.st.x, m.p[1] - p.st.y, m.p[2] - p.st.z), sp = Math.max(p.fast || 0, Math.hypot(...p.st.v)), kin = (M) => 0.5 * M * (sp + 5) ** 2 / 1e3;
    p.dn = Math.min(16, (p.dn ?? 16) + (now - (p.dt_ || now)) / 1e3 * 9);
    p.dt_ = now;
    if (p.dn < 1) return;
    let E = m.e;
    switch (m.k) {
      case "shot":
        if (!p.gun || far > (p.gun.reach || GUN.reach) + 160) return;
        E = Math.min(E, 80);
        break;
      case "car":
        if (p.plane || far > 12 + sp * 0.3) return;
        E = Math.min(E, kin(p.tank ? 62e3 : BIKES.includes(p.car?.id) ? 260 : 4600));
        break;
      case "tank":
        if (!p.tank || far > 14 + sp * 0.3) return;
        E = Math.min(E, kin(7e4));
        break;
      case "truck":
      case "bus":
        if (far > 60 || now - (p.shoveAt || 0) < 700) return;
        p.shoveAt = now;
        E = Math.min(E, 2600);
        break;
      // a vehicle in the street, thrown by this player
      case "plane":
      case "jet":
        if (!p.plane || m.k === "jet" !== p.jet || far > 60 + sp * 0.5 || now - (p.wreckAt || 0) < 3500) return;
        p.wreckAt = now;
        E = Math.min(E, kin(m.k === "jet" ? 15500 : 1150) + (p.jet ? 9e3 : 500));
        break;
      case "cannon":
      case "rocket":
      case "seeker":
      case "bomb": {
        const B = p.blows;
        if (!B || !(B[m.k] > 0) || far > 5200) return;
        B[m.k]--;
        E = Math.min(E, { cannon: 5200, rocket: 2600, seeker: 5200, bomb: 24e3 }[m.k]);
        break;
      }
      case "fuel":
        if (far > 900 || !PUMPS.some((q) => Math.hypot(q[0] - m.p[0], q[1] - m.p[2]) < 22) || now - (this.pumpAt || 0) < 200) return;
        this.pumpAt = now;
        E = Math.min(E, 9e3);
        break;
      // a filling station, and only there
      case "debris":
        if (far > 40 || now - (p.popAt || 0) < 2500) return;
        p.popAt = now;
        E = Math.min(E, 900);
        break;
      default:
        return;
    }
    p.dn--;
    const l = Math.hypot(...m.d) || 1;
    this.ruin.hit(m.p[0], m.p[1], m.p[2], m.k, E, m.d.map((v) => v / l));
    this.tellRuin();
  }
  change(p, k, v) {
    if (this.auto || !p.owner || !Object.hasOwn(OWNER, k)) return p.no("owner");
    if (!OWNER[k](v)) return p.no("bad");
    const w = this.world();
    if (k === "weather" && !allowedWeather(this.set.season, v)) return p.no("bad");
    if (k === "clock") {
      this.set.hour = w.hour;
      this.hourAt = Date.now();
    }
    this.set[k] = v;
    if (k === "hour") this.hourAt = Date.now();
    if (k === "season" && !allowedWeather(v, this.set.weather)) this.set.weather = "Clear";
    this.sendWorld(k === "season");
    this.dirty = 1;
  }
  sendWorld(jump) {
    const w = this.world();
    this.wkey = w.season + w.weather;
    this.all({ t: "world", w, at: Date.now(), jump: jump ? 1 : 0 });
    this.log?.("world", w.season, w.weather);
  }
  info() {
    const w = this.world(), run = [...this.races.values()].filter((r) => r.state !== "over");
    return { id: this.id, kind: this.kind, name: this.name, owner: this.auto ? null : this.ownerName, n: this.players.size, cap: this.cap, map: "Lakeview", season: w.season, weather: w.weather, hour: +w.hour.toFixed(2), day: w.day || 0, race: run.length ? COURSES[run[0].course].name : null };
  }
  // ---------- people ----------
  all(m, but) {
    const s = JSON.stringify(m);
    for (const p of this.players.values()) if (p !== but && p.ws) p.raw(s);
  }
  add(c) {
    const old = [...this.players.values()].find((p2) => p2.uid === c.uid);
    if (old) {
      if (old.ws) return c.no("dup");
      this.attach(old, c);
      this.all({ t: "back", id: old.id }, old);
      return old;
    }
    if (!c.uid || !c.name) return c.no("name");
    if (this.banned.has(c.uid)) return c.no("banned");
    if (this.players.size >= this.cap) return c.no("full");
    let id = 1;
    while (this.players.has(id)) id++;
    const p = new Player(id, c.uid, this);
    p.name = c.name;
    p.admin = c.admin;
    p.owner = !this.auto && c.uid === this.ownerId;
    if (p.owner) this.ownerName = p.name;
    this.players.set(id, p);
    this.attach(p, c);
    this.all({ t: "in", p: p.card() }, p);
    return p;
  }
  rename(p, name) {
    p.name = name;
    if (p.owner) this.ownerName = name;
    for (const r of this.races.values()) {
      if (r.by === p.id) r.byName = name;
      const q = r.runners.get(p.id);
      if (q) q.name = name;
    }
    for (const q of [...this.drag.lanes, ...this.drag.run]) if (q && q.id === p.id) q.name = name;
    this.all({ t: "name", id: p.id, name });
    for (const r of this.races.values()) if (r.state !== "over") r.tell();
  }
  attach(p, c) {
    p.ws = c.ws;
    p.conn = c;
    p.lost = 0;
    p.heard = Date.now();
    c.player = p;
    c.room = this;
    p.send({ t: "joined", ruin: this.ruin.save(), fell: [...this.fell.values()].map((v) => v.f), you: p.id, admin: p.admin ? 1 : 0, name: p.name, owner: p.owner ? 1 : 0, room: { ...this.info(), code: this.kind === "private" ? this.code : null }, w: this.world(), now: Date.now(), set: p.owner ? this.set : null, players: [...this.players.values()].filter((q) => q !== p).map((q) => q.card(1)), boats: this.harbor.state(), races: [...this.races.values()].map((r2) => r2.card()) });
    const r = p.race && this.races.get(p.race);
    if (r) r.back(p);
    if (this.drag.lanes.some(Boolean)) p.send(this.drag.card());
  }
  /** the line dropped: keep the place for a little while */
  drop(p) {
    p.ws = null;
    p.conn = null;
    p.lost = Date.now();
    this.all({ t: "away", id: p.id });
  }
  remove(p, why) {
    if (!this.players.delete(p.id)) return;
    this.drag.off(p);
    const r = p.race && this.races.get(p.race);
    if (r) r.leave(p);
    if (p.conn) {
      p.conn.player = null;
      p.conn.room = null;
    }
    this.all({ t: "out", id: p.id, why });
    if (!this.players.size) this.emptyAt = Date.now();
  }
  kick(p, id) {
    const q = this.players.get(id);
    if (this.auto || !p.owner) return p.no("owner");
    if (!q || q === p) return p.no("bad");
    if (q.admin) return p.no("bad");
    this.banned.add(q.uid);
    q.send({ t: "kicked" });
    this.remove(q, "kick");
    this.dirty = 1;
  }
  edit(p, m) {
    if (this.auto || !p.owner) return p.no("owner");
    if (m.name !== void 0) this.name = cleanName(m.name, 28, this.name);
    if (m.kind === "public" || m.kind === "private") {
      this.kind = m.kind;
      if (m.kind === "private" && !this.code) this.code = this.newCode();
    }
    if (Number.isInteger(m.cap) && m.cap >= Math.max(CAP_MIN, this.players.size) && m.cap <= CAP_MAX) this.cap = m.cap;
    this.dirty = 1;
    const i = this.info();
    for (const q of this.players.values()) q.send({ t: "room", room: { ...i, code: this.kind === "private" ? this.code : null } });
  }
  // ---------- what a player's game says ----------
  hear(p, m) {
    p.heard = Date.now();
    switch (m.t) {
      case "set":
        return this.change(p, String(m.k), m.v);
      case "kick":
        return this.kick(p, m.id);
      case "fell": {
        if (!Array.isArray(m.l) || m.l.length > 60 || !p.st) return;
        const now = Date.now();
        if (now - (p.fellAt || 0) > 2e3) {
          p.fellAt = now;
          p.fells = 0;
        }
        const l = [];
        for (const f of m.l) {
          if (!Array.isArray(f) || f.length !== 4 || !Number.isInteger(f[0]) || f[0] < 0 || f[0] > 6 || !Number.isInteger(f[1]) || f[1] < 0 || f[1] > (f[0] === 2 ? 4e5 : f[0] === 1 || f[0] === 4 ? 2e3 : 6e4) || !f.slice(2).every((v) => Number.isFinite(v) && Math.abs(v) <= 40)) continue;
          const k = f[0] + ":" + f[1];
          if (this.fell.has(k) || this.fell.size > 6e3 || (p.fells = (p.fells || 0) + 1) > 160) continue;
          this.fell.set(k, { f, at: now });
          l.push(f);
        }
        if (l.length) this.all({ t: "fell", l }, p);
        return;
      }
      case "ruin":
        return this.damage(p, m);
      case "rebuild":
        return this.rebuild(p);
      case "edit":
        return this.edit(p, m);
      case "car": {
        if (!CARS.includes(m.id) || typeof m.cfg !== "object" || !m.cfg || JSON.stringify(m.cfg).length > 6e3) return p.no("bad");
        if (adminOnly(m.id, m.cfg) && !p.admin) {
          p.refused = (p.refused || 0) + 1;
          return p.no("admin");
        }
        const again = p.plane && p.st && p.car?.id === m.id, armsWas = p.arms;
        p.shellAt = 0;
        p.shells = 0;
        p.tank = p.admin && TANKS.includes(m.id);
        p.plane = PLANES.includes(m.id);
        p.jet = p.plane && p.admin && m.id === "f16";
        p.arms = p.jet ? { left: { rk: 40, sk: 2, dr: 2 }, at: {}, fly: /* @__PURE__ */ new Map() } : null;
        if (again) p.arms = armsWas;
        else if (p.plane) {
          p.st = null;
          p.stand = -1;
          p.standAt = 0;
        }
        p.gun = p.jet ? { n: 8, t: Date.now(), rate: 24, reach: 1150 } : p.tank ? { n: 6, t: Date.now(), rate: 21 } : p.admin && ARMABLE.includes(m.id) && m.cfg.armor === "heavy" && m.cfg.turret === "m2" ? { n: 6, t: Date.now() } : null;
        p.car = { id: m.id, cfg: m.cfg };
        p.dmg = null;
        p.dirt = null;
        p.ver++;
        return this.all({ t: "car", id: p.id, car: p.car, ver: p.ver }, p);
      }
      case "hit": {
        const ok = (a) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < 50);
        if (!ok(m.p) || !ok(m.n) || !(m.s > 0 && m.s < 200) || !Array.isArray(m.off) || m.off.length > 1500 || !m.off.every((i) => Number.isInteger(i) && i >= 0 && i < 9e3)) return;
        const h = { p: m.p, n: m.n, s: m.s, off: m.off };
        if (m.e) {
          const r = p.race && this.races.get(p.race), b = r && r.host === p.id && r.bots.get(m.e);
          if (!b) return;
          const d2 = b.dmg ||= { hits: [], off: /* @__PURE__ */ new Set() };
          d2.hits.push({ p: h.p, n: h.n, s: h.s });
          if (d2.hits.length > 40) d2.hits.shift();
          for (const i of h.off) d2.off.add(i);
          return this.near(p, { t: "hit", id: m.e, ...h }, 1e9);
        }
        const d = p.dmg ||= { hits: [], off: /* @__PURE__ */ new Set() };
        d.hits.push({ p: h.p, n: h.n, s: h.s });
        if (d.hits.length > 40) d.hits.shift();
        for (const i of h.off) d.off.add(i);
        return this.near(p, { t: "hit", id: p.id, ...h }, 1e9);
      }
      // the roof gun: only from a truck the server knows has one, no faster than it can fire
      case "gun": {
        const G = p.gun, now = Date.now();
        if (!G || !Number.isFinite(m.y) || !Number.isFinite(m.p)) return;
        G.n = Math.min(8, G.n + (now - G.t) / 1e3 * (G.rate || GUN.rate + 1));
        G.t = now;
        const s = [];
        for (const h of Array.isArray(m.s) ? m.s.slice(0, 5) : []) {
          if (G.n < 1) break;
          if (!Array.isArray(h) || h.length !== 4 || !h.every(Number.isFinite) || !p.st || Math.hypot(h[0] - p.st.x, h[2] - p.st.z) > (G.reach || GUN.reach) + (p.jet ? 160 : 30)) continue;
          G.n--;
          G.left = Math.min(12, (G.left || 0) + 1);
          s.push(h.map((v) => +v.toFixed(2)));
        }
        G.on = m.on ? 1 : 0;
        return this.near(p, { t: "gun", id: p.id, on: G.on, y: +m.y.toFixed(3), p: +Math.max(GUN.p[0], Math.min(GUN.p[1], m.p)).toFixed(3), ...s.length ? { s } : {} }, p.jet ? 2600 : 900);
      }
      case "shell": {
        const v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < k), now = Date.now();
        if (!p.tank || !p.st || !v3(m.p, 1e4) || !v3(m.d, 1.01)) return;
        const far = Math.hypot(m.p[0] - p.st.x, m.p[2] - p.st.z), out = { t: "shell", id: p.id, e: m.e ? 1 : 0, p: m.p, d: m.d };
        if (!m.e) {
          if (now - p.shellAt < SHELL.gap || far > 14) return;
          p.shellAt = now;
          p.shells = 1;
          return this.near(p, out, 1600);
        }
        if (!p.shells || now - p.shellAt > 6e3 || far > SHELL.reach) return;
        p.shells = 0;
        (p.blows ||= {}).cannon = 1;
        out.k = m.k ? 2 : 1;
        if (m.k !== 2) out.k = 1;
        const q = m.to !== void 0 && this.players.get(m.to);
        for (const z2 of this.players.values()) if (z2 !== p && z2.st && Math.hypot(z2.st.x - m.p[0], z2.st.z - m.p[2]) < 16) z2.shotAt = now;
        if (q && q !== p && q.st && v3(m.at, 9) && v3(m.ld, 1.01) && Math.hypot(q.st.x - m.p[0], q.st.z - m.p[2]) < 14) {
          q.send({ ...out, me: 1, at: m.at, ld: m.ld });
          for (const z2 of this.players.values()) if (z2 !== p && z2 !== q && z2.st && Math.hypot(z2.st.x - p.st.x, z2.st.z - p.st.z) < 1600) z2.send(out);
          return;
        }
        return this.near(p, out, 1600);
      }
      case "stand":
        if (!p.plane) return;
        return this.park(p, Number.isInteger(m.want) ? m.want : -1);
      case "arms": {
        const A2 = p.arms, now = Date.now(), v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < k);
        if (!A2 || !p.st || !Object.hasOwn(A2.left, m.k) || !Number.isInteger(m.n) || m.n < 0 || m.n > 1e3 || !v3(m.p, 12e3) || !v3(m.d, 1.01)) return;
        const sp = Math.hypot(...p.st.v), far = Math.hypot(m.p[0] - p.st.x, m.p[2] - p.st.z), out = { t: "arms", id: p.id, e: m.e ? 1 : 0, k: m.k, n: m.n, p: m.p, d: m.d };
        if (!m.e) {
          if (!(A2.left[m.k] > 0) || now - (A2.at[m.k] || 0) < { rk: 75, sk: 800, dr: 550 }[m.k] || far > 30 + sp * 0.6 || !v3(m.v, 900)) return;
          A2.at[m.k] = now;
          A2.left[m.k]--;
          A2.fly.set(m.n, now);
          for (const [n, t] of A2.fly) if (now - t > 2e4) A2.fly.delete(n);
          return this.near(p, { ...out, v: m.v }, 3500);
        }
        if (!A2.fly.delete(m.n) || far > 5e3) return;
        {
          const k = { rk: "rocket", sk: "seeker", dr: "bomb" }[m.k];
          (p.blows ||= {})[k] = (p.blows[k] || 0) + 1;
        }
        out.h = m.h === 2 ? 2 : m.h ? 1 : 0;
        if (out.h) {
          for (const z2 of this.players.values()) if (z2 !== p && z2.st && Math.hypot(z2.st.x - m.p[0], z2.st.z - m.p[2]) < 24) z2.shotAt = now;
        }
        const q = m.to !== void 0 && this.players.get(m.to);
        if (out.h && q && q !== p && q.st && v3(m.at, 9) && v3(m.ld, 1.01) && Math.hypot(q.st.x - m.p[0], q.st.z - m.p[2]) < 18 + Math.hypot(...q.st.v) * 0.5) {
          q.send({ ...out, me: 1, at: m.at, ld: m.ld });
          for (const z2 of this.players.values()) if (z2 !== p && z2 !== q && z2.st && Math.hypot(z2.st.x - p.st.x, z2.st.z - p.st.z) < 3500) z2.send(out);
          return;
        }
        return this.near(p, out, 3500);
      }
      case "sonic": {
        const now = Date.now();
        if (!p.jet || !p.st || Math.hypot(...p.st.v) < 270 || now - (p.sonicAt || 0) < 4e3) return;
        p.sonicAt = now;
        return this.near(p, { t: "sonic", id: p.id }, 4e3);
      }
      case "shot": {
        const G = p.gun, v3 = (a, k) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < k);
        if (!G || !(G.left >= 1) || !p.st || !v3(m.p, 9) || !v3(m.d, 1.01)) return;
        let q = this.players.get(m.to), e = 0, st = q?.st;
        if (!q) for (const r of this.races.values()) {
          const b = r.bots.get(m.to);
          if (b && b.st) {
            e = m.to;
            st = b.st;
            q = this.players.get(r.host);
          }
        }
        if (!q || q === p && !e || !st || Math.hypot(p.st.x - st.x, p.st.z - st.z) > (G.reach || GUN.reach) + (p.jet ? 160 : 20)) return;
        G.left--;
        if (!e) q.shotAt = Date.now();
        p.hitsMade = (p.hitsMade || 0) + 1;
        return q.send({ t: "shot", id: p.id, p: m.p, d: m.d, ...e ? { e } : {} });
      }
      // a car says it is burning, or has blown up. Only one that was really shot, or stood beside one that blew up, can
      case "burn":
        if (!p.plane && Date.now() - (p.shotAt || 0) > 6e4) return;
        return this.near(p, { t: "burn", id: p.id, on: m.on ? 1 : 0 }, 900);
      case "boom": {
        const now = Date.now();
        if (!p.plane && now - (p.shotAt || 0) > 6e4 || now - (p.boomAt || 0) < 3e3 || !p.st) return;
        p.boomAt = now;
        for (const q of this.players.values()) if (q !== p && q.st && Math.hypot(q.st.x - p.st.x, q.st.z - p.st.z) < 14) q.shotAt = now;
        return this.near(p, { t: "boom", id: p.id }, 1200);
      }
      case "tow": {
        const q = this.players.get(m.to);
        if (q && q !== p && p.st && q.st && Math.hypot(p.st.x - q.st.x, p.st.z - q.st.z) < 45) q.send({ t: "tow", id: p.id, on: m.on ? 1 : 0 });
        return;
      }
      case "fix":
        p.dmg = null;
        return this.all({ t: "fix", id: p.id }, p);
      case "dirt":
        if (typeof m.d !== "string" || m.d.length > 9e3 || !/^[A-Za-z0-9+/=]*$/.test(m.d)) return;
        p.dirt = m.d;
        return this.near(p, { t: "dirt", id: p.id, d: m.d }, 700);
      case "bump": {
        let q = this.players.get(m.to), e = 0;
        if (!q) for (const r of this.races.values()) {
          const b = r.bots.get(m.to);
          if (b && b.st && r.host !== p.id) {
            e = m.to;
            q = this.players.get(r.host);
            if (q) q = { st: b.st, send: (x) => this.players.get(r.host)?.send({ ...x, e }) };
          }
        }
        if (!q || !p.st || !q.st || Math.hypot(p.st.x - q.st.x, p.st.z - q.st.z) > 25 || !Array.isArray(m.j) || !m.j.every((v) => Number.isFinite(v) && Math.abs(v) < 60) || !Array.isArray(m.p) || !m.p.every(Number.isFinite)) return;
        return q.send({ t: "bump", id: p.id, j: m.j.slice(0, 3), p: m.p.slice(0, 3) });
      }
      case "drag":
        return this.drag.hear(p, m);
      case "race":
        return this.newRace(p, m);
      case "rjoin": {
        const r = this.races.get(m.id);
        return p.plane ? p.no("plane") : r ? r.join(p) : p.no("racegone");
      }
      case "rleave": {
        const r = this.races.get(p.race);
        return r && r.leave(p);
      }
      case "rgo": {
        const r = this.races.get(p.race);
        return r && r.by === p.id && r.state === "lobby" && r.fill();
      }
      case "rready": {
        const r = this.races.get(p.race);
        return r && r.ready.add(p.id);
      }
      case "rout": {
        const r = this.races.get(p.race), q = r && r.host === p.id && r.runners.get(m.key);
        if (q && q.eid && !q.done) q.out = 1;
        return;
      }
      case "cp": {
        const r = this.races.get(p.race);
        return r && r.pass(p, m);
      }
    }
  }
  near(p, m, far) {
    const s = JSON.stringify(m);
    for (const q of this.players.values()) if (q !== p && q.ws && (!p.st || !q.st || Math.hypot(p.st.x - q.st.x, p.st.z - q.st.z) < far)) q.raw(s);
  }
  /** aircraft appear on a stand at the airfield and nowhere else. The server gives them out, one to a player */
  park(p, want, back) {
    const now = Date.now(), busy = STANDS.map((s, i2) => [...this.players.values()].some((q) => q !== p && (q.plane && q.stand === i2 && now - q.standAt < 2e4 || q.st && q.st.y < 4 && Math.hypot(q.st.x - s.x, q.st.z - s.z) < 11))), taken = busy.flatMap((b, i2) => b ? [i2] : []);
    let i = want >= 0 && want < STANDS.length && !busy[want] ? want : busy.indexOf(false);
    p.stand = i;
    p.standAt = i < 0 ? 0 : now;
    p.askAt = now;
    if (p.arms) p.arms.left = { rk: 40, sk: 2, dr: 2 };
    p.send({ t: "stand", i, busy: taken, ...back ? { back: 1 } : {} });
  }
  /** a new place for an aircraft counts only on the stand it was given */
  grounded(p, s) {
    const q = STANDS[p.stand], now = Date.now();
    if (q && now - p.standAt < 25e3 && Math.hypot(s.x - q.x, s.z - q.z) < 12 && s.y < 4) return true;
    p.jump = (p.jump || 0) + 1;
    if (now - (p.askAt || 0) > 1500) this.park(p, p.stand, 1);
    return false;
  }
  binary(p, b) {
    p.heard = Date.now();
    const now = Date.now(), D = new DataView(b.buffer, b.byteOffset, b.byteLength), t = b[0];
    if (t === T_STATE && b.length === 5 + SIZE) {
      const s = unpack(D, 5);
      if (!sane(s) || !p.plane && (s.y > 900 || Math.hypot(...s.v) > 190 || Math.abs(s.x) > 6e3 || Math.abs(s.z) > 6e3)) {
        p.bad = (p.bad || 0) + 1;
        return;
      }
      let age = (now >>> 0) - D.getUint32(1, true) | 0;
      age = Math.max(0, Math.min(900, age));
      s.at = now - age;
      const o = p.st;
      if (p.plane && !(o && (s.tp === o.tp || Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z) < 640 * Math.min(25, (now - p.sat) / 1e3) + 60)) && !this.grounded(p, s)) return;
      if (p.arms && Math.hypot(...s.v) < 2 && STANDS.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 11)) p.arms.left = { rk: 40, sk: 2, dr: 2 };
      if (o && s.tp === o.tp) {
        const dt = Math.max(0.02, (now - p.sat) / 1e3), d = Math.hypot(s.x - o.x, s.z - o.z);
        if (d > (p.plane ? 640 : 150) * dt + (p.plane ? 90 : 45)) {
          p.jump = (p.jump || 0) + 1;
          return;
        }
      } else p.warp = now;
      {
        const v = Math.hypot(...s.v);
        p.fast = Math.max(v, (p.fast || 0) - 45 * Math.min(0.5, (now - (p.sat || now)) / 1e3));
      }
      p.st = s;
      p.sat = now;
      p.buf = Buffer.from(b.subarray(5));
      p.fresh = 1;
    } else if (t === T_BOTS) {
      const r = p.race && this.races.get(p.race);
      if (!r || r.host !== p.id || r.state === "over") return;
      const n = b[5];
      if (b.length !== 6 + n * (SIZE + 1) || n > 8) return;
      let age = (now >>> 0) - D.getUint32(1, true) | 0;
      age = Math.max(0, Math.min(900, age));
      for (let i = 0, o = 6; i < n; i++, o += SIZE + 1) {
        const e = r.bots.get(b[o]);
        if (!e) continue;
        const s = unpack(D, o + 1);
        if (!sane(s)) continue;
        s.at = now - age;
        e.st = s;
        e.buf = Buffer.from(b.subarray(o + 1, o + 1 + SIZE));
        e.fresh = 1;
      }
    }
  }
  // ---------- races ----------
  newRace(p, m) {
    if (p.plane) return p.no("plane");
    if (p.race) return p.no("inrace");
    const C = Object.hasOwn(COURSES, m.course) && COURSES[m.course];
    if (!C || !RACE_CAPS.includes(m.cap)) return p.no("bad");
    if (C.bike && !BIKES.includes(p.car?.id)) return p.no("bikes");
    if ([...this.races.values()].some((r2) => r2.course === m.course && r2.state !== "over")) return p.no("raceon");
    const laps = Number.isInteger(m.laps) ? Math.max(1, Math.min(LAPS_MAX, m.laps)) : C.laps;
    let id = 1;
    while (this.races.has(id)) id++;
    const r = new Race(this, id, p, { course: m.course, cap: m.cap, laps, ai: m.ai === false ? 0 : 1 });
    this.races.set(id, r);
    r.join(p);
  }
  // ---------- every tick ----------
  tick(now) {
    if (this.poison) {
      this.poison = 0;
      throw new Error("test crash");
    }
    this.n++;
    const dt = 1 / RATE;
    for (const p of [...this.players.values()]) {
      if (p.ws && now - p.heard > SILENT_MS) {
        try {
          p.ws.terminate();
        } catch {
        }
        this.drop(p);
      }
      if (!p.ws && now - p.lost > HOLD_MS) this.remove(p, "lost");
    }
    if (this.n % 2 === 0) {
      const w = this.world(now);
      this.harbor.count = w.boats / 100;
      this.harbor.env.S.storm = w.weather === "Thunderstorm" ? 1 : w.weather === "Hail" ? 0.85 : w.weather === "Rain" ? 0.22 : 0;
      this.harbor.step(dt * 2, [...this.players.values()].filter((p) => p.st && p.st.y < -3).map((p) => p.st));
      if (w.season + w.weather !== this.wkey) this.sendWorld(this.wkey && !this.wkey.startsWith(w.season));
      if (this.n % (RATE * 30) === 0) this.all({ t: "world", w, at: now });
    }
    if (this.n % (RATE * 5) === 0 && this.fell.size) {
      const l = [];
      for (const [k, v] of this.fell) if (this.mendFor && now - v.at > this.mendFor) {
        this.fell.delete(k);
        l.push(v.f.slice(0, 2));
        if (l.length > 300) break;
      }
      if (l.length) this.all({ t: "rose", l });
    }
    if (this.n % 2 === 0) {
      this.ruin.step();
      if (this.n % (RATE * 5) === 0 && this.mendFor && this.ruin.S.size) this.ruin.mend(this.mendFor / 1e3, (b) => [...this.players.values()].some((p) => p.st && p.st.x > b.x0 - 35 && p.st.x < b.x1 + 35 && p.st.z > b.z0 - 35 && p.st.z < b.z1 + 35));
      this.tellRuin();
    }
    if (this.n % (RATE * 2) === 0) this.all({ t: "boats", b: this.harbor.state(), at: now });
    for (const r of [...this.races.values()]) r.tick(now);
    this.drag.tick(now);
    this.spread(now);
  }
  /** where everybody is. Close by: every tick. Further off: less often; on the far side of town just enough for the map */
  spread(now) {
    const E = [];
    for (const p of this.players.values()) if (p.st && p.ws) E.push([p.id, p, p]);
    for (const r of this.races.values()) for (const b of r.bots.values()) if (b.st) E.push([b.eid, b, null]);
    for (const p of this.players.values()) {
      if (!p.ws || p.ws.bufferedAmount > 2e5) continue;
      const L = [];
      for (const [id, e, who2] of E) {
        if (who2 === p || !who2 && this.races.get(e.race)?.host === p.id) continue;
        const d = p.st ? Math.hypot(p.st.x - e.st.x, p.st.z - e.st.z) : 9e9, air = e.plane || p.plane, every = d < (air ? 900 : 260) ? 1 : d < (air ? 2600 : 700) ? air ? 2 : 4 : air ? 6 : 12;
        if ((this.n + id) % every) continue;
        if (!e.fresh && every === 1 && now - e.st.at > 400 && this.n % 10) continue;
        L.push([id, e]);
      }
      if (!L.length) {
        if (this.n % 10 === 0) p.ws.send(head(now, 0));
        continue;
      }
      const b = Buffer.allocUnsafe(6 + L.length * ENTRY);
      head(now, L.length, b);
      let o = 6;
      for (const [id, e] of L) {
        b[o] = id;
        b.writeUInt16LE(Math.max(0, Math.min(65535, now - e.st.at)), o + 1);
        e.buf.copy(b, o + 3);
        o += ENTRY;
      }
      p.ws.send(b);
    }
    for (const [, e] of E) e.fresh = 0;
  }
};
var head = (now, n, b = Buffer.allocUnsafe(6)) => {
  b[0] = T_WORLD;
  b.writeUInt32LE(now >>> 0, 1);
  b[5] = n;
  return b;
};
var Player = class {
  constructor(id, uid, room) {
    Object.assign(this, { id, uid, room, admin: false, car: null, dmg: null, dirt: null, st: null, race: 0, ver: 0 });
  }
  raw(s) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(s);
  }
  send(m) {
    this.raw(JSON.stringify(m));
  }
  no(why) {
    this.send({ t: "no", why, text: WHY[why] });
  }
  card(full) {
    return { id: this.id, name: this.name, admin: this.admin ? 1 : 0, owner: this.owner ? 1 : 0, car: this.car, ver: this.ver, race: this.race, away: this.ws ? 0 : 1, ...full ? { dmg: this.dmg && { hits: this.dmg.hits, off: [...this.dmg.off] }, dirt: this.dirt } : {} };
  }
};
var Strip = class {
  constructor(room) {
    this.room = room;
    this.lanes = [null, null];
    this.state = "idle";
    this.run = [null, null];
  }
  card() {
    return { t: "dlane", lanes: this.lanes.map((q) => q && { id: q.id, name: q.name, st: q.st }) };
  }
  tell() {
    this.room.all(this.card());
  }
  hear(p, m) {
    const now = Date.now();
    if (m.a === "off") return this.off(p);
    if (m.a === "lane") {
      const i2 = m.lane === -1 ? 0 : m.lane === 1 ? 1 : -1;
      if (i2 < 0 || !p.st || ![0, 1, 2].includes(m.st)) return;
      const dx = p.st.x - DW.x - m.lane * DW.lane, d = p.st.z - DW.z;
      if (Math.abs(dx) > 6 || d < -8 || d > 40) return;
      if (this.state !== "idle") return;
      const o = this.lanes[1 - i2], q = this.lanes[i2];
      if (q && q.id !== p.id) return;
      if (o && o.id === p.id) this.lanes[1 - i2] = null;
      if (o && o.ai && o.id !== p.id) return;
      if (q && q.st === m.st && q.ai === (m.ai ? 1 : 0)) return;
      this.lanes[i2] = { id: p.id, name: p.name, st: m.st, ai: m.ai ? 1 : 0, at: m.st === 2 ? q?.st === 2 ? q.at : now : 0 };
      return this.tell();
    }
    const i = this.run.findIndex((r2) => r2 && r2.id === p.id), r = this.run[i];
    if (this.state !== "run" || !r) return;
    const T = (now - this.at - TREE.green) / 1e3;
    if (m.a === "go") {
      if (r.gone || !Number.isFinite(m.rt) || m.rt < -2 || m.rt > 30 || m.rt > T + 0.25 || m.rt < T - 2.5) return;
      r.gone = 1;
      r.rt = m.rt;
      r.foul = m.rt < 0 ? 1 : 0;
      return this.room.all({ t: "dgo", id: p.id, lane: i ? 1 : -1, rt: r.rt, foul: r.foul });
    }
    if (m.a === "fin") {
      if (r.end) return;
      r.end = now;
      const ok = Number.isFinite(m.et) && m.et > 4 && m.et < 60 && r.gone && r.rt + m.et < T + 0.5 && r.rt + m.et > T - 12 && p.st && p.st.z < DW.z - DW.len * 0.6;
      r.et = ok && !m.dnf ? m.et : 0;
      r.mph = ok && Number.isFinite(m.mph) ? Math.max(0, Math.min(400, m.mph)) : 0;
      r.dnf = r.et ? 0 : 1;
      if (this.run.every((q) => !q || q.end)) this.end();
    }
  }
  off(p) {
    if (this.state === "run") {
      const r = this.run.find((r2) => r2 && r2.id === p.id);
      if (r && !r.end) {
        r.end = Date.now();
        r.dnf = 1;
        if (this.run.every((q) => !q || q.end)) this.end();
      }
      return;
    }
    const i = this.lanes.findIndex((q) => q && q.id === p.id);
    if (i >= 0) {
      this.lanes[i] = null;
      this.tell();
    }
  }
  tick(now) {
    if (this.state === "run") {
      if (now - this.at > 45e3) {
        for (const r of this.run) if (r && !r.end) {
          r.end = now;
          r.dnf = 1;
        }
        this.end();
      }
      return;
    }
    if (this.state === "done") {
      if (now > this.clear) {
        this.state = "idle";
        this.lanes = [null, null];
        this.tell();
      }
      return;
    }
    const L = this.lanes, on2 = L.filter(Boolean), held = (q) => q.st === 2 ? now - q.at : 0;
    if (!on2.length || !on2.every((q) => held(q) > (on2.length === 2 || q.ai ? 1100 : 3500))) return;
    this.state = "run";
    this.at = now + 700 + Math.floor(Math.random() * 1100);
    this.run = L.map((q) => q && { id: q.id, name: q.name, rt: 0, et: 0, mph: 0 });
    this.room.all({ t: "dtree", at: this.at, lanes: L.map((q) => q ? q.id : 0), names: L.map((q) => q ? q.name : "") });
  }
  end() {
    const [a, b] = this.run, clean = (r) => r && { id: r.id, name: r.name, rt: r.rt || 0, et: r.et || 0, mph: r.mph || 0, foul: r.foul ? 1 : 0, dnf: r.dnf ? 1 : 0 }, A2 = clean(a), B = clean(b), w = winner(A2, B);
    this.state = "done";
    this.clear = Date.now() + 2500;
    this.room.all({ t: "dend", res: [A2, B], win: !w ? 0 : w === A2 ? -1 : 1 });
  }
};
var Race = class {
  constructor(room, id, p, o) {
    Object.assign(this, { room, id, by: p.id, byName: p.name, state: "lobby", runners: /* @__PURE__ */ new Map(), bots: /* @__PURE__ */ new Map(), ready: /* @__PURE__ */ new Set(), born: Date.now(), ...o });
    this.C = COURSES[o.course];
    this.T = this.C.get();
    this.endLobby = this.born + LOBBY_MS;
  }
  get humans() {
    return [...this.runners.values()].filter((r) => r.pid);
  }
  card() {
    return { id: this.id, by: this.by, byName: this.byName, course: this.course, name: this.C.name, type: this.C.type, place: this.C.place, laps: this.laps, cap: this.cap, n: this.humans.length, open: this.state === "lobby" ? this.cap - this.humans.length : 0, ai: this.ai, state: this.state, left: Math.max(0, this.endLobby - Date.now()), who: this.humans.map((r) => r.pid), bots: /lobby|over/.test(this.state) ? [] : [...this.bots.values()].map((b) => ({ ...b.card, dmg: b.dmg && { hits: b.dmg.hits, off: [...b.dmg.off] } })) };
  }
  tell() {
    this.room.all({ t: "race", r: this.card() });
  }
  join(p) {
    if (p.race) return p.no("inrace");
    if (this.C.bike && !BIKES.includes(p.car?.id)) return p.no("bikes");
    if (this.state !== "lobby") return p.no("racegone");
    if (this.humans.length >= this.cap) return p.no("racefull");
    p.race = this.id;
    this.runners.set(p.id, { key: p.id, pid: p.id, name: p.name, cp: CHECKS - 1, lap: 0, n: 0, done: 0, laps: [] });
    this.tell();
    if (this.humans.length >= this.cap) this.endLobby = Math.min(this.endLobby, Date.now() + 3e3);
  }
  leave(p) {
    p.race = 0;
    const r = this.runners.get(p.id);
    if (!r) return;
    if (this.state === "lobby") {
      this.runners.delete(p.id);
      if (!this.humans.length) return this.over("empty");
      if (this.by === p.id) {
        const n = this.humans[0];
        this.by = n.pid;
        this.byName = n.name;
      }
      return this.tell();
    }
    if (this.state === "over") return;
    if (!r.done) r.out = 1;
    r.gone = 1;
    if (!this.humans.some((q) => !q.gone)) return this.over("empty");
    if (this.host === p.id) this.newHost();
    this.tell();
  }
  /** somebody whose line dropped is back. If nobody was left to drive the computer cars, that job is theirs again */
  back(p) {
    if (this.state === "lobby" || this.state === "over") return;
    const alone = !this.host || this.host === p.id;
    if (alone) this.host = 0;
    p.send({ t: "rstart", r: this.card(), ...this.setup(p.id), again: 1, goAt: this.goAt || 0 });
    if (alone) this.newHost();
  }
  newHost() {
    const n = this.humans.find((q) => !q.gone && this.room.players.get(q.pid)?.ws);
    this.host = n ? n.pid : 0;
    if (n) this.to(n.pid, { t: "rhost", id: this.id, bots: [...this.bots.values()].map((b) => ({ ...b.card, at: b.st && { x: b.st.x, y: b.st.y, z: b.st.z, q: b.st.q, v: b.st.v }, prog: this.where(this.runners.get(b.eid)) })) });
    for (const q of this.humans) if (!q.gone && q.pid !== this.host) this.to(q.pid, { t: "rhostis", host: this.host });
  }
  to(id, m) {
    this.room.players.get(id)?.send(m);
  }
  racers(m) {
    const s = JSON.stringify(m);
    for (const q of this.humans) if (!q.gone) this.room.players.get(q.pid)?.raw(s);
  }
  /** the lobby closes: computers take the places nobody took, never more than the race was made for */
  fill() {
    const names = shuffle(RACERS), cars = shuffle(this.C.bike ? BIKES : RACE_CARS), coats = shuffle(COATS), need = this.ai ? this.cap - this.humans.length : 0, kinds = shuffle(PEOPLE), used = /* @__PURE__ */ new Set();
    for (const r of this.room.races.values()) for (const e2 of r.bots.keys()) used.add(e2);
    let e = 100;
    for (let i = 0; i < need; i++) {
      while (used.has(e)) e++;
      used.add(e);
      const k = kinds[i % kinds.length], card = { eid: e, name: names[i], car: cars[i % cars.length], coat: coats[i % coats.length], kind: k.id, seed: (0, import_node_crypto.randomInt)(1e6) };
      this.bots.set(e, { eid: e, race: this.id, card, st: null });
      this.runners.set(e, { key: e, eid: e, name: card.name, cp: CHECKS - 1, lap: 0, n: 0, done: 0, laps: [] });
    }
    if (this.runners.size < 2 && !this.ai) {
    }
    const G = gridOf(this.course), order = [...shuffle([...this.bots.keys()]), ...shuffle(this.humans.map((q) => q.key))];
    order.forEach((k, i) => {
      this.runners.get(k).grid = i;
    });
    void G;
    this.host = this.humans[0].pid;
    this.state = "load";
    this.loadAt = Date.now();
    for (const q of this.humans) this.to(q.pid, { t: "rstart", r: this.card(), ...this.setup(q.pid) });
    this.tell();
  }
  setup() {
    return { host: this.host, grid: [...this.runners.values()].map((r) => ({ key: r.key, pid: r.pid || 0, name: r.name, g: r.grid })), bots: [...this.bots.values()].map((b) => b.card) };
  }
  where(r) {
    return { lap: r.lap, cp: r.cp, n: r.n, done: r.done };
  }
  /** somebody says they crossed a checkpoint. It has to be the next one, they have to be there, and they cannot have flown */
  pass(p, m) {
    if (this.state !== "run") return;
    const r = this.runners.get(m.key), now = Date.now();
    if (!r || r.done || r.out || m.key !== p.id && !(this.host === p.id && r.eid)) return;
    const st = r.eid ? this.bots.get(r.eid).st : p.st, next = (r.cp + 1) % CHECKS;
    if (m.c !== next || !st) return this.refuse(r, "order");
    const q = this.T.on(st.x, st.z), gap = this.T.len / CHECKS, ahead = ((q.s - next * gap) % this.T.len + this.T.len * 1.5) % this.T.len - this.T.len / 2;
    if (q.d > this.T.half + 22 || Math.abs(ahead) > (!r.n && this.C.chute ? 150 : 60)) return this.refuse(r, "place");
    if (r.n && now - r.at < gap / 110 * 1e3) return this.refuse(r, "fast");
    r.cp = next;
    r.n++;
    r.at = now;
    if (next === 0) {
      if (r.lap > 0) {
        const l = now - r.lapAt;
        r.laps.push(l);
        if (!r.best || l < r.best) r.best = l;
      }
      r.lap++;
      r.lapAt = now;
      if (r.lap > this.laps) this.finish(r, now);
    }
    if (r.pid) this.to(r.pid, { t: "cpok", c: next, lap: r.lap, n: r.n });
  }
  refuse(r, why) {
    r.refused = (r.refused || 0) + 1;
    r.why = why;
    if (r.pid) this.to(r.pid, { t: "cpno", why, cp: r.cp, lap: r.lap });
    else if (this.host) this.to(this.host, { t: "cpno", key: r.key, why, cp: r.cp, lap: r.lap });
  }
  finish(r, now) {
    r.done = now - this.goAt;
    r.place = [...this.runners.values()].filter((q) => q.done).length;
    this.room.all({ t: "rfin", id: this.id, key: r.key, name: r.name, place: r.place, time: r.done });
    if (!this.closeAt && r.pid) this.closeAt = now + 9e4;
  }
  order() {
    const prog = (r) => {
      if (r.done) return 1e9 - r.done;
      const st = r.eid ? this.bots.get(r.eid)?.st : this.room.players.get(r.pid)?.st;
      let f = 0;
      if (st) {
        const q = this.T.on(st.x, st.z), g = this.T.len / CHECKS, a = ((q.s - r.cp * g) % this.T.len + this.T.len * 1.5) % this.T.len - this.T.len / 2;
        f = Math.max(-0.5, Math.min(1.5, a / g));
      }
      return r.n + f - (r.out ? 1e5 : 0);
    };
    return [...this.runners.values()].map((r) => [r, prog(r)]).sort((a, b) => b[1] - a[1]);
  }
  tick(now) {
    if (this.state === "lobby") {
      if (now > this.endLobby) this.fill();
      else if (this.room.n % (RATE * 5) === 0) this.tell();
      return;
    }
    if (this.host && !this.room.players.get(this.host)?.ws) this.newHost();
    if (this.state === "load") {
      const need = this.humans.filter((q) => !q.gone);
      if (need.every((q) => this.ready.has(q.pid)) || now - this.loadAt > 4e4) {
        this.state = "count";
        this.goAt = now + 6e3;
        this.racers({ t: "rcount", id: this.id, goAt: this.goAt });
        this.tell();
      }
      return;
    }
    if (this.state === "count") {
      if (now >= this.goAt) {
        this.state = "run";
        this.tell();
      }
      return;
    }
    if (this.state === "run") {
      if (this.room.n % 10 === 0) this.racers({ t: "rpos", id: this.id, now, o: this.order().map(([r]) => [r.key, r.lap, r.done || 0, r.out ? 1 : 0]) });
      const people = this.humans.filter((q) => !q.gone);
      if (people.every((q) => q.done || q.out) && [...this.runners.values()].every((q) => q.done || q.out || q.gone) || this.closeAt && now > this.closeAt || now - this.goAt > 30 * 6e4) this.over("done");
      return;
    }
    if (this.state === "over" && now - this.overAt > 8e3) this.room.races.delete(this.id);
  }
  over(why) {
    if (this.state === "over") return;
    const res = this.order().map(([r], i) => ({ key: r.key, name: r.name, human: r.pid ? 1 : 0, place: i + 1, time: r.done || 0, best: r.best || 0, laps: r.laps.length, out: r.done ? 0 : 1 }));
    this.state = "over";
    this.overAt = Date.now();
    if (why === "done") this.room.all({ t: "rend", id: this.id, name: this.C.name, res, who: this.humans.filter((q) => !q.gone).map((q) => q.pid) });
    for (const q of this.humans) {
      const p = this.room.players.get(q.pid);
      if (p && p.race === this.id) p.race = 0;
    }
    this.bots.clear();
    this.tell();
  }
};

// server/accounts.js
var import_node_fs = __toESM(require("node:fs"));
var import_node_path = __toESM(require("node:path"));
var import_node_crypto2 = require("node:crypto");

// src/net/names.js
var NAME_MIN = 3;
var NAME_MAX = 16;
var ADMIN = "frog";
var LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", 9: "g" };
var nameKey = (s) => String(s).toLowerCase().replace(/[_-]/g, "").replace(/0/g, "o").replace(/[1l]/g, "i");
var read = (s) => String(s).toLowerCase().replace(/[_-]/g, "").replace(/[0-9]/g, (c) => LEET[c] ?? c);
var bare = (s) => String(s).toLowerCase().replace(/[^a-z]/g, "");
var RUDE = /f+u+c+k|f+u+k+e*r|s+h+i+t(?!ak|ake)|n+i+g+(?:e+r|a|g)|f+a+g+(?:o+t|s?$)|c+u+n+t|r+e+t+a+r+d|n+a+z+i|h+i+t+l+e+r|(?<![gdt]|sc|t)r+a+p+(?:e(?!z)|ist)|p+e+n+i+s|v+a+g+i+n|b+i+t+c+h|w+h+o+r+e|s+l+u+t(?!s?ky)|p+u+s+s+y|a+s+s+h+o+l|d+i+c+k(?!en|ins)|(?<!pea|han|bab|hay|gam|shuttle)c+o+c+k(?!tail|pit|er|atoo|roach)|(?<!s|to|r)p+e+d+o(?!m)|p+o+r+n|j+i+z+z|k+i+k+e|c+h+i+n+k|t+r+a+n+n+y|(?<!ra|rac|ty|co)c+o+o+n(?!ey)|k+k+k|m+o+l+e+s+t|w+a+n+k|t+w+a+t|b+o+o+b|d+i+l+d+o|h+e+i+l|k+y+s$|r+a+c+i+s+t/;
var POWER = /admin|administrator|moderator|^mods?$|^gm$|gamemaster|developer|^dev(?:team)?$|^staff|staff$|official|wreckworks|^owner$|gameowner|^system$|^server$|^support$|helpdesk|anthropic/;
var PLAIN = /^(?:you|me|player|driver|guest|computer|anonymous|nobody|everyone|everybody|unknown|null|undefined|none|bot)$/;
var FROG = /^(?:the|real|its?|iam|im|mr|sir|true|og|only|not|a|x+|z+|i+)*f+r+o+[gq]+(?:s|dev|real|og|yt|tv|hd|x+|z+|i+|alt|main|two|jr)*$/;
var TEXT = {
  short: `Use at least ${NAME_MIN} characters.`,
  long: `Use ${NAME_MAX} characters or fewer.`,
  chars: "Use letters, numbers, _ and - only.",
  letter: "Use at least one letter.",
  edge: "Start and end with a letter or number.",
  rude: "That name is not allowed. Pick something everybody can read.",
  power: "That name could be mistaken for somebody who runs the game. Pick a different one.",
  frog: "That username is reserved. Pick a different one.",
  plain: "Pick a name that is your own.",
  taken: "That username is unavailable. Somebody else has it, or one that looks the same.",
  slow: "Too many tries. Wait a minute and try again.",
  key: "That is not the right key.",
  nokey: "The admin key has not been set up on the server yet.",
  fixed: "The frog account keeps its name.",
  none: "Pick a username first.",
  code: "No username has that recovery code.",
  down: "The game server is not answering. Check your internet connection and try again.",
  bad: "That did not work. Try again."
};
function badName(s) {
  if (typeof s !== "string") return "short";
  if (/[^A-Za-z0-9_-]/.test(s)) return "chars";
  if (s.length < NAME_MIN) return "short";
  if (s.length > NAME_MAX) return "long";
  if (!/[A-Za-z]/.test(s)) return "letter";
  if (/^[_-]|[_-]$/.test(s)) return "edge";
  const k = read(s), b = bare(s), i = nameKey(s);
  if (FROG.test(k) || FROG.test(b) || FROG.test(k.replace(/i/g, ""))) return "frog";
  if (RUDE.test(k) || RUDE.test(b)) return "rude";
  if (POWER.test(k) || POWER.test(b) || POWER.test(i)) return "power";
  if (PLAIN.test(b)) return "plain";
  return null;
}

// server/accounts.js
var sha = (s) => (0, import_node_crypto2.createHash)("sha256").update(String(s)).digest("hex");
var TOKEN = /^[\w-]{16,64}$/;
var CODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var no = (why, x) => ({ ok: 0, why, text: TEXT[why] || TEXT.bad, ...x });
var Accounts = class {
  /** key: the admin key, from the server's own settings. It is never written to the file or to the log */
  constructor(dir, key, log2 = () => {
  }) {
    this.file = import_node_path.default.join(dir, "accounts.json");
    this.dir = dir;
    this.log = log2;
    this.adminKey = typeof key === "string" && key.trim().length >= 12 ? sha(key.trim()) : null;
    this.by = /* @__PURE__ */ new Map();
    this.names = /* @__PURE__ */ new Map();
    this.tokens = /* @__PURE__ */ new Map();
    this.tries = /* @__PURE__ */ new Map();
    this.load();
    setInterval(() => {
      const n = Date.now();
      for (const [k, L] of this.tries) if (!L.some((t) => n - t < 9e5)) this.tries.delete(k);
    }, 6e5).unref?.();
  }
  load() {
    let L = [];
    try {
      L = JSON.parse(import_node_fs.default.readFileSync(this.file, "utf8"));
    } catch (e) {
      if (e.code !== "ENOENT") {
        this.log("accounts file unreadable, keeping a copy", e.message);
        try {
          import_node_fs.default.copyFileSync(this.file, this.file + ".bad-" + Date.now());
        } catch {
        }
      }
    }
    for (const a of Array.isArray(L) ? L : []) if (a?.id && typeof a.name === "string") this.keep({ id: a.id, name: a.name, role: a.id === ADMIN ? "admin" : "player", tokens: Array.isArray(a.tokens) ? a.tokens : [], code: a.code || null, made: a.made || 0, changed: a.changed || 0 });
    if (!this.by.has(ADMIN)) this.keep({ id: ADMIN, name: ADMIN, role: "admin", tokens: [], code: null, made: Date.now(), changed: 0 });
    const f = this.by.get(ADMIN), was = (Array.isArray(L) ? L : []).find((a) => a?.id === ADMIN)?.kf || null;
    f.kf = this.adminKey ? sha("kf" + this.adminKey) : null;
    if (was !== f.kf && f.tokens.length) {
      for (const t of f.tokens) this.tokens.delete(t);
      f.tokens = [];
    }
    if (was !== f.kf) this.save();
  }
  keep(a) {
    this.by.set(a.id, a);
    this.names.set(nameKey(a.name), a.id);
    for (const t of a.tokens) this.tokens.set(t, a.id);
  }
  save() {
    try {
      import_node_fs.default.mkdirSync(this.dir, { recursive: true });
      import_node_fs.default.writeFileSync(this.file + ".new", JSON.stringify([...this.by.values()]));
      import_node_fs.default.renameSync(this.file + ".new", this.file);
      return true;
    } catch (e) {
      this.log("could not save accounts", e.message);
      return false;
    }
  }
  /** at most n tries of one kind from one address in so many ms */
  slow(kind, ip, n, ms) {
    const k = kind + ip, now = Date.now(), L = (this.tries.get(k) || []).filter((t) => now - t < ms);
    if (L.length >= n) {
      this.tries.set(k, L);
      return true;
    }
    L.push(now);
    this.tries.set(k, L);
    return false;
  }
  of(token) {
    return typeof token === "string" && TOKEN.test(token) ? this.by.get(this.tokens.get(sha(token))) || null : null;
  }
  view(a) {
    return a ? { name: a.name, role: a.role } : null;
  }
  free(name, me) {
    const id = this.names.get(nameKey(name));
    return !id || id === me?.id;
  }
  // ---- what a browser may ask ----
  me(q) {
    const token = typeof q.token === "string" && TOKEN.test(q.token) ? q.token : (0, import_node_crypto2.randomUUID)();
    return { ok: 1, token, acct: this.view(this.of(token)) };
  }
  check(q, ip) {
    if (this.slow("check", ip, 90, 6e4)) return no("slow");
    const why = badName(q.name);
    if (why) return no(why);
    return this.free(q.name, this.of(q.token)) ? { ok: 1 } : no("taken");
  }
  /** make a username, or change the one this browser has */
  claim(q, ip) {
    if (typeof q.token !== "string" || !TOKEN.test(q.token)) return no("bad");
    if (this.slow("claim", ip, 40, 6e4)) return no("slow");
    const a = this.of(q.token), name = q.name, why = badName(name);
    if (a?.role === "admin") return no("fixed");
    if (why) return no(why);
    if (!this.free(name, a)) return no("taken");
    if (a) {
      if (a.name === name) return { ok: 1, acct: this.view(a) };
      if (this.slow("rename", a.id, 12, 36e5)) return no("slow");
      this.names.delete(nameKey(a.name));
      a.name = name;
      a.changed = Date.now();
      this.names.set(nameKey(name), a.id);
      this.save();
      this.renamed?.(a);
      return { ok: 1, acct: this.view(a) };
    }
    if (this.slow("new", ip, 30, 36e5)) return no("slow");
    const b = { id: (0, import_node_crypto2.randomUUID)(), name, role: "player", tokens: [sha(q.token)], code: null, made: Date.now(), changed: 0 };
    this.keep(b);
    this.save();
    return { ok: 1, acct: this.view(b) };
  }
  /** frog signs in with the key that only the server's owner can read */
  admin(q, ip) {
    if (typeof q.token !== "string" || !TOKEN.test(q.token)) return no("bad");
    if (!this.adminKey) return no("nokey");
    if (this.slow("admin", ip, 5, 9e5) || this.slow("admin", "*", 60, 9e5)) return no("slow");
    const got = Buffer.from(sha(String(q.key ?? "").trim().slice(0, 200)), "hex");
    if (!(0, import_node_crypto2.timingSafeEqual)(got, Buffer.from(this.adminKey, "hex"))) {
      this.log("admin key refused");
      return no("key");
    }
    const f = this.by.get(ADMIN);
    this.move(q.token, f);
    this.log("frog signed in");
    return { ok: 1, acct: this.view(f) };
  }
  /** this browser now belongs to that account. A username nobody can reach any more is given back */
  move(token, a) {
    const t = sha(token), was = this.by.get(this.tokens.get(t));
    if (was === a) return;
    if (was) {
      was.tokens = was.tokens.filter((x) => x !== t);
      if (!was.tokens.length && !was.code && was.role !== "admin") {
        this.by.delete(was.id);
        this.names.delete(nameKey(was.name));
      }
      this.changed?.(was, token);
    }
    a.tokens.push(t);
    if (a.tokens.length > 8) this.tokens.delete(a.tokens.shift());
    this.tokens.set(t, a.id);
    this.save();
  }
  signout(q) {
    const a = this.of(q.token);
    if (!a) return { ok: 1, acct: null };
    const t = sha(q.token);
    if (a.role !== "admin" && !a.code) return no("bad");
    a.tokens = a.tokens.filter((x) => x !== t);
    this.tokens.delete(t);
    this.save();
    this.changed?.(a, q.token);
    return { ok: 1, acct: null };
  }
  /** a code to bring the username to another phone or computer. Asking again replaces the old one */
  code(q, ip) {
    const a = this.of(q.token);
    if (!a) return no("none");
    if (a.role === "admin") return no("fixed");
    if (this.slow("code", ip, 10, 6e4)) return no("slow");
    const b = (0, import_node_crypto2.randomBytes)(12);
    let c = "";
    for (let i = 0; i < 12; i++) c += CODE[b[i] % CODE.length];
    a.code = sha(c);
    this.save();
    return { ok: 1, code: c.replace(/(.{4})(?=.)/g, "$1-") };
  }
  restore(q, ip) {
    if (typeof q.token !== "string" || !TOKEN.test(q.token)) return no("bad");
    if (this.slow("restore", ip, 8, 6e5)) return no("slow");
    const c = String(q.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""), h = sha(c), a = c.length === 12 && [...this.by.values()].find((x) => x.code === h);
    if (!a) return no("code");
    this.move(q.token, a);
    return { ok: 1, acct: this.view(a) };
  }
};
var ASK = ["me", "check", "claim", "admin", "signout", "code", "restore"];

// server/server.js
var PORT = +process.env.PORT || 8080;
var HERE = import_node_path2.default.dirname(process.argv[1]);
var ONE = !import_node_fs2.default.existsSync(import_node_path2.default.join(HERE, "public"));
var PUB = process.env.PUBLIC || (ONE ? HERE : import_node_path2.default.join(HERE, "public"));
var DATA = process.env.DATA || process.env.RAILWAY_VOLUME_MOUNT_PATH || import_node_path2.default.join(HERE, "data");
var TEST = process.env.WW_TEST === "1";
var SAVE = import_node_path2.default.join(DATA, "servers.json");
var MAX_ROOMS = 40;
var log = (...a) => console.log((/* @__PURE__ */ new Date()).toISOString().slice(11, 19), ...a);
var accounts = new Accounts(DATA, process.env.FROG_KEY, log);
accounts.renamed = (a) => {
  for (const r of rooms.values()) {
    if (r.ownerId === a.id) {
      r.ownerName = a.name;
      r.dirty = 1;
    }
    for (const p of r.players.values()) if (p.uid === a.id) r.rename(p, a.name);
  }
};
accounts.changed = (a, token) => {
  for (const r of rooms.values()) for (const p of [...r.players.values()]) if (p.uid === a.id && p.conn?.token === token) {
    p.send({ t: "closed", why: "account" });
    r.remove(p, "left");
  }
};
var rooms = /* @__PURE__ */ new Map();
var codes = () => new Set([...rooms.values()].map((r) => r.code));
var newCode = () => {
  for (; ; ) {
    let c = "";
    for (let i = 0; i < CODE_LEN; i++) c += ALPHABET[(0, import_node_crypto3.randomInt)(ALPHABET.length)];
    if (!codes().has(c)) return c;
  }
};
var makeAuto = (k) => {
  const r = new Room({ id: "public-" + (k + 1), k, kind: "auto", name: "Public Server " + (k + 1) });
  rooms.set(r.id, r);
  return r;
};
for (let k = 0; k < 3; k++) makeAuto(k);
var makeOwn = (o) => {
  const r = new Room({ ...o, newCode });
  r.newCode = newCode;
  if (r.kind === "private" && !r.code) r.code = newCode();
  rooms.set(r.id, r);
  return r;
};
function save() {
  try {
    import_node_fs2.default.mkdirSync(DATA, { recursive: true });
    const L = [...rooms.values()].filter((r) => !r.auto).map((r) => ({ id: r.id, kind: r.kind, name: r.name, cap: r.cap, code: r.code, ownerToken: r.ownerToken, ownerId: r.ownerId, ownerName: r.ownerName, set: { ...r.set, hour: r.world().hour }, banned: [...r.banned] }));
    import_node_fs2.default.writeFileSync(SAVE + ".new", JSON.stringify(L));
    import_node_fs2.default.renameSync(SAVE + ".new", SAVE);
  } catch (e) {
    log("could not save", e.message);
  }
}
try {
  for (const o of JSON.parse(import_node_fs2.default.readFileSync(SAVE, "utf8"))) makeOwn(o);
} catch {
}
var ORDER = { auto: 0, public: 1 };
var list = () => [...rooms.values()].filter((r) => r.kind !== "private").sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || (a.auto ? a.k - b.k : b.players.size - a.players.size)).map((r) => r.info());
var last = Date.now();
var owed = 0;
setInterval(() => {
  const now = Date.now();
  owed = Math.min(5, owed + (now - last) / (1e3 / RATE));
  last = now;
  for (; owed >= 1; owed--) for (const r of [...rooms.values()]) try {
    r.tick(now);
    if (r.dirty) {
      r.dirty = 0;
      save();
    }
    if (!r.auto && !r.players.size && now - r.emptyAt > EMPTY_MS) {
      rooms.delete(r.id);
      save();
      log("closed", r.name);
    }
  } catch (e) {
    restore(r, e);
  }
}, 1e3 / RATE / 2);
function restore(r, e) {
  log("server", r.id, "crashed:", e.message, "- restoring");
  let n;
  if (r.auto) n = makeAuto(r.k);
  else n = makeOwn({ id: r.id, kind: r.kind, name: r.name, cap: r.cap, code: r.code, ownerToken: r.ownerToken, ownerId: r.ownerId, ownerName: r.ownerName, set: r.set, banned: [...r.banned] });
  n.restored = (r.restored || 0) + 1;
  for (const p of r.players.values()) {
    p.race = 0;
    p.room = n;
    n.players.set(p.id, p);
  }
  for (const p of n.players.values()) if (p.conn) {
    p.conn.room = n;
    n.attach(p, p.conn);
  }
}
var files = /* @__PURE__ */ new Map();
var TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon" };
function file(name) {
  if (ONE && !process.env.PUBLIC && name !== "index.html") return null;
  const f = import_node_path2.default.join(PUB, name);
  if (!f.startsWith(PUB)) return null;
  let s;
  try {
    s = import_node_fs2.default.statSync(f);
  } catch {
    return null;
  }
  if (!s.isFile()) return null;
  let q = files.get(f);
  if (!q || q.m !== s.mtimeMs) {
    const b = import_node_fs2.default.readFileSync(f);
    q = { m: s.mtimeMs, b, z: import_node_zlib.default.gzipSync(b, { level: 6 }), tag: `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"` };
    files.set(f, q);
  }
  return q;
}
var web = import_node_http.default.createServer((q, a) => {
  const u = new URL(q.url, "http://x"), J2 = (o, c = 200) => {
    a.writeHead(c, { "content-type": "application/json", "cache-control": "no-store", "access-control-allow-origin": "*" });
    a.end(JSON.stringify(o));
  };
  if (u.pathname === "/health") return J2({ ok: 1, servers: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.players.size, 0), up: Math.round(process.uptime()), mb: Math.round(process.memoryUsage().rss / 1e6) });
  if (u.pathname === "/api/servers") return J2(list());
  if (u.pathname.startsWith("/api/me/")) {
    const what = u.pathname.slice(8), o = q.headers.origin;
    if (q.method !== "POST" || !ASK.includes(what) || !/^application\/json/.test(q.headers["content-type"] || "") || o && o.replace(/^https?:\/\//, "") !== q.headers.host) {
      a.writeHead(403);
      return a.end();
    }
    let s = "", big = false;
    q.on("data", (d) => {
      if ((s += d).length > 2e3) {
        big = true;
        q.destroy();
      }
    });
    q.on("end", () => {
      if (big) return;
      let m;
      try {
        m = JSON.parse(s);
      } catch {
      }
      if (!m || typeof m !== "object") m = {};
      let r;
      try {
        r = accounts[what](m, ipOf(q));
      } catch (e) {
        log("account", what, e.message);
        r = { ok: 0, why: "bad", text: "That did not work. Try again." };
      }
      a.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      a.end(JSON.stringify(r));
    });
    return;
  }
  if (TEST && u.pathname === "/test/crash") {
    const r = rooms.get(u.searchParams.get("id"));
    if (r) r.poison = 1;
    return J2({ ok: !!r });
  }
  if (TEST && u.pathname === "/test/exit") {
    J2({ ok: 1 });
    return setTimeout(() => process.exit(7), 50);
  }
  if (TEST && u.pathname === "/test/room") {
    const r = rooms.get(u.searchParams.get("id"));
    if (r && u.searchParams.get("mend")) r.mendMs = +u.searchParams.get("mend");
    return J2(r && { ...r.info(), restored: r.restored || 0, boats: r.harbor.state(), races: [...r.races.values()].map((x) => ({ ...x.card(), run: [...x.runners.values()], host: x.host })) });
  }
  let p;
  try {
    p = decodeURIComponent(u.pathname);
  } catch {
    p = "/";
  }
  const f = file(p === "/" ? "index.html" : p.slice(1));
  if (!f) {
    a.writeHead(404, { "content-type": "text/plain" });
    return a.end("Not found");
  }
  if (q.headers["if-none-match"] === f.tag) {
    a.writeHead(304);
    return a.end();
  }
  const z2 = /gzip/.test(q.headers["accept-encoding"] || "");
  a.writeHead(200, { "content-type": TYPE[import_node_path2.default.extname(p === "/" ? ".html" : p)] || (p === "/" ? TYPE[".html"] : "application/octet-stream"), "cache-control": "no-cache", etag: f.tag, "x-content-type-options": "nosniff", ...z2 ? { "content-encoding": "gzip" } : {} });
  a.end(q.method === "HEAD" ? void 0 : z2 ? f.z : f.b);
});
var wss = new import_websocket_server.default({ server: web, path: "/play", maxPayload: 24e3, perMessageDeflate: false });
var tries = /* @__PURE__ */ new Map();
var perIp = /* @__PURE__ */ new Map();
setInterval(() => tries.clear(), 6e4);
var ipOf = (q) => process.env.RAILWAY_ENVIRONMENT_ID && q.headers["x-real-ip"] || String(q.headers["x-forwarded-for"] || "").split(",")[0].trim() || q.socket.remoteAddress;
wss.on("connection", (ws, req) => {
  const ip = ipOf(req), c = { ws, ip, token: null, uid: null, admin: false, name: "", player: null, room: null, bin: 60, js: 80, t: Date.now(), over: 0, send: (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)), no: (why) => c.send({ t: "no", why, text: WHY[why] }) };
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  if (!TEST && perIp.get(ip) > 40) return ws.close(1013, "too many");
  ws.on("error", () => {
  });
  ws.on("message", (d, bin) => {
    const now = Date.now(), dt = (now - c.t) / 1e3;
    c.t = now;
    if (c.player) c.player.heard = now;
    c.bin = Math.min(60, c.bin + dt * 45);
    c.js = Math.min(80, c.js + dt * 25);
    if (bin ? --c.bin < 0 : --c.js < 0) {
      if (++c.over > 600) ws.close(1008, "too fast");
      return;
    }
    if (bin) {
      if (c.player) try {
        c.room.binary(c.player, d);
      } catch (e) {
        log("binary", e.message);
      }
      return;
    }
    let m;
    try {
      m = JSON.parse(d);
    } catch {
      return;
    }
    if (!m || typeof m !== "object") return;
    try {
      talk(c, m);
    } catch (e) {
      log("message", m.t, e.message);
    }
  });
  ws.on("pong", () => {
    if (c.player) c.player.heard = Date.now();
  });
  const beat = setInterval(() => {
    if (ws.readyState === 1) ws.ping();
  }, 5e3);
  ws.on("close", () => {
    clearInterval(beat);
    perIp.set(ip, perIp.get(ip) - 1);
    if (perIp.get(ip) < 1) perIp.delete(ip);
    if (c.player && c.player.ws === ws) c.room.drop(c.player);
  });
});
function who(c) {
  const a = accounts.of(c.token);
  c.uid = a ? a.id : null;
  c.name = a ? a.name : "";
  c.admin = a?.role === "admin";
  return a;
}
function talk(c, m) {
  if (m.t === "ping") return c.send({ t: "pong", a: m.a, now: Date.now() });
  if (m.t === "hello") {
    if (m.v !== PROTOCOL) return c.no("version");
    c.token = typeof m.token === "string" && /^[\w-]{16,64}$/.test(m.token) ? m.token : (0, import_node_crypto3.randomUUID)();
    who(c);
    for (const r of rooms.values()) if (c.uid && !r.ownerId && r.ownerToken === c.token) {
      r.ownerId = c.uid;
      r.ownerName = c.name;
      r.dirty = 1;
    }
    return c.send({ t: "hello", now: Date.now(), token: c.token, name: c.name, role: c.admin ? "admin" : "player", list: list() });
  }
  if (!c.token) return;
  if (m.t === "list") return c.send({ t: "list", list: list() });
  if ((m.t === "create" || m.t === "join") && !who(c)) return c.no("name");
  if (m.t === "create") {
    if (c.room) return c.no("bad");
    if ([...rooms.values()].some((r2) => r2.ownerId === c.uid)) return c.no("many");
    if (rooms.size >= MAX_ROOMS) return c.no("busy");
    const cap = Number.isInteger(m.cap) ? Math.max(CAP_MIN, Math.min(CAP_MAX, m.cap)) : 12, set = { ...OWNER_START };
    for (const k in OWNER) if (m.set && OWNER[k](m.set[k])) set[k] = m.set[k];
    if (!allowedWeather(set.season, set.weather)) set.weather = "Clear";
    const r = makeOwn({ id: "p-" + (0, import_node_crypto3.randomUUID)().slice(0, 8), kind: m.kind === "private" ? "private" : "public", name: cleanName(m.name, 28, c.name + "'s server"), cap, ownerId: c.uid, ownerName: c.name, set });
    save();
    log("created", r.kind, r.name, r.cap);
    return r.add(c);
  }
  if (m.t === "join") {
    if (c.room) return c.no("bad");
    let r;
    if (m.code !== void 0) {
      if (tries.get(c.ip) >= 12) return c.no("slow");
      const code = cleanCode(m.code);
      r = [...rooms.values()].find((q) => q.kind === "private" && q.code === code);
      if (!r) {
        tries.set(c.ip, (tries.get(c.ip) || 0) + 1);
        return c.no("code");
      }
    } else {
      r = rooms.get(m.id);
      if (!r || r.kind === "private" && !(m.again && [...r.players.values()].some((p) => p.uid === c.uid)) && r.ownerId !== c.uid) return c.no("gone");
    }
    return r.add(c);
  }
  if (m.t === "close" && c.room && c.player.owner) {
    const r = c.room;
    for (const p of [...r.players.values()]) {
      p.send({ t: "closed" });
      r.remove(p, "closed");
    }
    rooms.delete(r.id);
    return save();
  }
  if (m.t === "leave") {
    if (c.player) {
      const p = c.player, r = c.room;
      r.remove(p, "left");
      c.send({ t: "left", list: list() });
    }
    return;
  }
  if (m.t === "mine") return c.send({ t: "mine", list: [...rooms.values()].filter((r) => c.uid && r.ownerId === c.uid).map((r) => ({ ...r.info(), code: r.code || null })) });
  if (c.player) c.room.hear(c.player, m);
}
process.on("uncaughtException", (e) => {
  log("uncaught", e.stack);
});
process.on("unhandledRejection", (e) => log("unhandled", e));
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => {
  save();
  process.exit(0);
});
web.listen(PORT, () => log("Wreckworks is open on port", PORT, "- servers:", [...rooms.keys()].join(" ")));
/*! Bundled license information:

three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2024 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
