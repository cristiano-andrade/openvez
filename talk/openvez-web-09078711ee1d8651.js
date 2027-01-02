import { connect, send } from './snippets/openvez-web-8ec9f1c5f9947655/src/connection.js';
import { readPicture, validPicture } from './snippets/openvez-web-8ec9f1c5f9947655/src/pictures.js';
import { preview, speak } from './snippets/openvez-web-8ec9f1c5f9947655/src/speech.js';
import { clearSettings, loadBoard, loadSettings, saveBoard, saveSettings } from './snippets/openvez-web-8ec9f1c5f9947655/src/storage.js';
import * as import1 from "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js"
import * as import2 from "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js"
import * as import3 from "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js"
import * as import4 from "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js"
import * as import5 from "./snippets/openvez-web-8ec9f1c5f9947655/src/storage.js"
import * as import6 from "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js"
import * as import7 from "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js"
import * as import8 from "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js"
import * as import9 from "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js"
import * as import10 from "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js"
import * as import11 from "./snippets/openvez-web-8ec9f1c5f9947655/src/offline.js"


export class IntoUnderlyingByteSource {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        IntoUnderlyingByteSourceFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_intounderlyingbytesource_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get autoAllocateChunkSize() {
        const ret = wasm.intounderlyingbytesource_autoAllocateChunkSize(this.__wbg_ptr);
        return ret >>> 0;
    }
    cancel() {
        const ptr = this.__destroy_into_raw();
        wasm.intounderlyingbytesource_cancel(ptr);
    }
    /**
     * @param {ReadableByteStreamController} controller
     * @returns {Promise<any>}
     */
    pull(controller) {
        const ret = wasm.intounderlyingbytesource_pull(this.__wbg_ptr, controller);
        return ret;
    }
    /**
     * @param {ReadableByteStreamController} controller
     */
    start(controller) {
        wasm.intounderlyingbytesource_start(this.__wbg_ptr, controller);
    }
    /**
     * @returns {ReadableStreamType}
     */
    get type() {
        const ret = wasm.intounderlyingbytesource_type(this.__wbg_ptr);
        return __wbindgen_enum_ReadableStreamType[ret];
    }
}
if (Symbol.dispose) IntoUnderlyingByteSource.prototype[Symbol.dispose] = IntoUnderlyingByteSource.prototype.free;

export class IntoUnderlyingSink {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        IntoUnderlyingSinkFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_intounderlyingsink_free(ptr, 0);
    }
    /**
     * @param {any} reason
     * @returns {Promise<any>}
     */
    abort(reason) {
        const ptr = this.__destroy_into_raw();
        const ret = wasm.intounderlyingsink_abort(ptr, reason);
        return ret;
    }
    /**
     * @returns {Promise<any>}
     */
    close() {
        const ptr = this.__destroy_into_raw();
        const ret = wasm.intounderlyingsink_close(ptr);
        return ret;
    }
    /**
     * @param {any} chunk
     * @returns {Promise<any>}
     */
    write(chunk) {
        const ret = wasm.intounderlyingsink_write(this.__wbg_ptr, chunk);
        return ret;
    }
}
if (Symbol.dispose) IntoUnderlyingSink.prototype[Symbol.dispose] = IntoUnderlyingSink.prototype.free;

export class IntoUnderlyingSource {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        IntoUnderlyingSourceFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_intounderlyingsource_free(ptr, 0);
    }
    cancel() {
        const ptr = this.__destroy_into_raw();
        wasm.intounderlyingsource_cancel(ptr);
    }
    /**
     * @param {ReadableStreamDefaultController} controller
     * @returns {Promise<any>}
     */
    pull(controller) {
        const ret = wasm.intounderlyingsource_pull(this.__wbg_ptr, controller);
        return ret;
    }
}
if (Symbol.dispose) IntoUnderlyingSource.prototype[Symbol.dispose] = IntoUnderlyingSource.prototype.free;
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_debug_string_ad5ded44070a42e5: function(arg0, arg1) {
            const ret = debugString(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_is_falsy_8e3832844fa525cc: function(arg0) {
            const ret = !arg0;
            return ret;
        },
        __wbg___wbindgen_is_function_93e4d34929e77742: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_null_fd4dbb75614cd67b: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_undefined_0f0b54445780118d: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_string_get_034cf9622094c65b: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_5fdf39e2e70b75b3: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg__wbg_cb_unref_ab6f575739c988e0: function(arg0) {
            arg0._wbg_cb_unref();
        },
        __wbg_activeElement_b8961cfe0ed384bd: function(arg0) {
            const ret = arg0.activeElement;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_addEventListener_bcd03727e08c6222: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            arg0.addEventListener(getStringFromWasm0(arg1, arg2), arg3);
        }, arguments); },
        __wbg_add_c19c35c7098b7e98: function() { return handleError(function (arg0, arg1, arg2) {
            arg0.add(getStringFromWasm0(arg1, arg2));
        }, arguments); },
        __wbg_appendChild_fb3ba2adab204ee4: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.appendChild(arg1);
            return ret;
        }, arguments); },
        __wbg_body_e6037ae69d53bc0d: function(arg0) {
            const ret = arg0.body;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_buffer_bf568ceefb878e94: function(arg0) {
            const ret = arg0.buffer;
            return ret;
        },
        __wbg_byobRequest_c47ba315a64a5e53: function(arg0) {
            const ret = arg0.byobRequest;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_byteLength_304617f9f807f228: function(arg0) {
            const ret = arg0.byteLength;
            return ret;
        },
        __wbg_byteOffset_4a857a9f6b28f0a1: function(arg0) {
            const ret = arg0.byteOffset;
            return ret;
        },
        __wbg_call_7d3ce3f94da3e920: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.call(arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_cancelBubble_44ea42d2df4e6c31: function(arg0) {
            const ret = arg0.cancelBubble;
            return ret;
        },
        __wbg_classList_d6d22664e53b4b6d: function(arg0) {
            const ret = arg0.classList;
            return ret;
        },
        __wbg_clearSettings_6a228546c8da85a2: function() { return handleError(function () {
            const ret = clearSettings();
            return ret;
        }, arguments); },
        __wbg_cloneNode_222888ba7a9b8336: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.cloneNode(arg1 !== 0);
            return ret;
        }, arguments); },
        __wbg_cloneNode_e6ba584e9d8e3d53: function() { return handleError(function (arg0) {
            const ret = arg0.cloneNode();
            return ret;
        }, arguments); },
        __wbg_close_cb0539992668a31b: function() { return handleError(function (arg0) {
            arg0.close();
        }, arguments); },
        __wbg_close_e1169689bf95f1dd: function() { return handleError(function (arg0) {
            arg0.close();
        }, arguments); },
        __wbg_composedPath_eeadb97620f612c0: function(arg0) {
            const ret = arg0.composedPath();
            return ret;
        },
        __wbg_connect_642a1ab5674f3992: function(arg0, arg1) {
            connect(getStringFromWasm0(arg0, arg1));
        },
        __wbg_content_9d5feaa5b0f371a8: function(arg0) {
            const ret = arg0.content;
            return ret;
        },
        __wbg_contrast_4adb4017ca6c6d18: function(arg0) {
            const ret = arg0.highContrast;
            return ret;
        },
        __wbg_createComment_36208a22f7485f67: function(arg0, arg1, arg2) {
            const ret = arg0.createComment(getStringFromWasm0(arg1, arg2));
            return ret;
        },
        __wbg_createElementNS_c1b49e519fc16f9f: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            const ret = arg0.createElementNS(arg1 === 0 ? undefined : getStringFromWasm0(arg1, arg2), getStringFromWasm0(arg3, arg4));
            return ret;
        }, arguments); },
        __wbg_createElement_95dac9c58105f023: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.createElement(getStringFromWasm0(arg1, arg2));
            return ret;
        }, arguments); },
        __wbg_createTextNode_09c79e06d51e45aa: function(arg0, arg1, arg2) {
            const ret = arg0.createTextNode(getStringFromWasm0(arg1, arg2));
            return ret;
        },
        __wbg_deleteProperty_111fc1bb71b01f09: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.deleteProperty(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_documentElement_2bfd186d8e650162: function(arg0) {
            const ret = arg0.documentElement;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_document_40dee5b86b2bf5c8: function(arg0) {
            const ret = arg0.document;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_enqueue_d0f1ff87519a94ec: function() { return handleError(function (arg0, arg1) {
            arg0.enqueue(arg1);
        }, arguments); },
        __wbg_firstElementChild_0760bd325cc5afdd: function(arg0) {
            const ret = arg0.firstElementChild;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_focus_b46ffde1e40b847c: function() { return handleError(function (arg0) {
            arg0.focus();
        }, arguments); },
        __wbg_getAttribute_0551f07952d11592: function(arg0, arg1, arg2, arg3) {
            const ret = arg1.getAttribute(getStringFromWasm0(arg2, arg3));
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_getElementById_460fb5d0e73f5ed8: function(arg0, arg1, arg2) {
            const ret = arg0.getElementById(getStringFromWasm0(arg1, arg2));
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_get_3cff25fa59904b7a: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_ce7b8250a72cbec9: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_hasAttribute_b64fe770475e6808: function(arg0, arg1, arg2) {
            const ret = arg0.hasAttribute(getStringFromWasm0(arg1, arg2));
            return ret;
        },
        __wbg_host_e591161c52313678: function(arg0) {
            const ret = arg0.host;
            return ret;
        },
        __wbg_id_19b24fece1807556: function(arg0, arg1) {
            const ret = arg1.id;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_insertBefore_048bd00e48090162: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.insertBefore(arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_instanceof_Element_dc990532886f0a84: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Element;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_HtmlElement_8fa26947cc32b7c2: function(arg0) {
            let result;
            try {
                result = arg0 instanceof HTMLElement;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_ShadowRoot_cfe3d88d618a2a14: function(arg0) {
            let result;
            try {
                result = arg0 instanceof ShadowRoot;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Window_a068c279556a11b5: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Window;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_is_899f46168e409645: function(arg0, arg1) {
            const ret = Object.is(arg0, arg1);
            return ret;
        },
        __wbg_key_9d9bff738537d8ad: function(arg0, arg1) {
            const ret = arg1.key;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_language_b7d6661ee60e2b7e: function(arg0, arg1) {
            const ret = arg1.language;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_latest_faf7d01995f7919c: function(arg0, arg1) {
            const ret = arg1.latest;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_length_6113f018ede03ea4: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_level_0d58bf84b68ae951: function(arg0) {
            const ret = arg0.textLevel;
            return ret;
        },
        __wbg_loadBoard_9dda535cc6f4f02a: function() { return handleError(function () {
            const ret = loadBoard();
            return ret;
        }, arguments); },
        __wbg_loadSettings_d2db3d7ef19bb9ed: function() { return handleError(function () {
            const ret = loadSettings();
            return ret;
        }, arguments); },
        __wbg_locale_6c5b99cd747af626: function(arg0, arg1) {
            const ret = arg1.locale;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_motion_51cf48eee44eb65c: function(arg0) {
            const ret = arg0.reduceMotion;
            return ret;
        },
        __wbg_navigator_8344ec4e58f202aa: function(arg0) {
            const ret = arg0.navigator;
            return ret;
        },
        __wbg_new_057435f404eef6c3: function(arg0, arg1) {
            const ret = new Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_typed_5626f04d075a71c3: function(arg0, arg1) {
            try {
                var state0 = {a: arg0, b: arg1};
                var cb0 = (arg0, arg1) => {
                    const a = state0.a;
                    state0.a = 0;
                    try {
                        return wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___js_sys_9145ae1a5d5cf1cb___Function_fn_wasm_bindgen_f2e45b207a2a13ec___JsValue_____wasm_bindgen_f2e45b207a2a13ec___sys__Undefined___js_sys_9145ae1a5d5cf1cb___Function_fn_wasm_bindgen_f2e45b207a2a13ec___JsValue_____wasm_bindgen_f2e45b207a2a13ec___sys__Undefined_______true_(a, state0.b, arg0, arg1);
                    } finally {
                        state0.a = a;
                    }
                };
                const ret = new Promise(cb0);
                return ret;
            } finally {
                state0.a = 0;
            }
        },
        __wbg_new_with_byte_offset_and_length_9b4db171a26606f7: function(arg0, arg1, arg2) {
            const ret = new Uint8Array(arg0, arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_parentNode_d6ede7c411c85f3b: function(arg0) {
            const ret = arg0.parentNode;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_preventDefault_9d2a2b6573c700e6: function(arg0) {
            arg0.preventDefault();
        },
        __wbg_preview_479028fddfbbd4ec: function(arg0, arg1, arg2, arg3) {
            preview(getStringFromWasm0(arg0, arg1), getStringFromWasm0(arg2, arg3));
        },
        __wbg_previous_72e63efd006c4f8c: function(arg0, arg1) {
            const ret = arg1.previous;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_queueMicrotask_9e73c5a742105aee: function(arg0) {
            const ret = arg0.queueMicrotask;
            return ret;
        },
        __wbg_queueMicrotask_b2213c44829576f6: function(arg0) {
            queueMicrotask(arg0);
        },
        __wbg_readPicture_e28e95a77115dc51: function() { return handleError(function (arg0) {
            const ret = readPicture(arg0);
            return ret;
        }, arguments); },
        __wbg_removeAttribute_b5c6109083798105: function() { return handleError(function (arg0, arg1, arg2) {
            arg0.removeAttribute(getStringFromWasm0(arg1, arg2));
        }, arguments); },
        __wbg_removeEventListener_a23f07eefb5ed649: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            arg0.removeEventListener(getStringFromWasm0(arg1, arg2), arg3);
        }, arguments); },
        __wbg_remove_040df22a8294fda1: function(arg0) {
            arg0.remove();
        },
        __wbg_remove_2cbe1ef55e01fde2: function(arg0) {
            arg0.remove();
        },
        __wbg_remove_f54730eb6bb49390: function() { return handleError(function (arg0, arg1, arg2) {
            arg0.remove(getStringFromWasm0(arg1, arg2));
        }, arguments); },
        __wbg_repeat_32af8eae128768bb: function(arg0) {
            const ret = arg0.repeat;
            return ret;
        },
        __wbg_resolve_d51a0e2292cabc19: function(arg0) {
            const ret = Promise.resolve(arg0);
            return ret;
        },
        __wbg_respond_f6b04c3de6219150: function() { return handleError(function (arg0, arg1) {
            arg0.respond(arg1 >>> 0);
        }, arguments); },
        __wbg_revision_985d5ce5269243dc: function(arg0) {
            const ret = arg0.revision;
            return ret;
        },
        __wbg_saveBoard_7278457f015998dc: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            let v0;
            if (arg1 !== 0) {
                v0 = getStringFromWasm0(arg1, arg2);
                wasm.__wbindgen_free(arg1, arg2 * 1, 1);
            }
            let v1;
            if (arg3 !== 0) {
                v1 = getStringFromWasm0(arg3, arg4);
                wasm.__wbindgen_free(arg3, arg4 * 1, 1);
            }
            const ret = saveBoard(arg0, v0, v1);
            return ret;
        }, arguments); },
        __wbg_saveSettings_cdb8d76eec5ef30b: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            const ret = saveSettings(getStringFromWasm0(arg0, arg1), arg2, arg3 !== 0, arg4 !== 0);
            return ret;
        }, arguments); },
        __wbg_send_4dc678259c2fc3c2: function(arg0, arg1) {
            send(getStringFromWasm0(arg0, arg1));
        },
        __wbg_setAttribute_da6fb20d806dec79: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            arg0.setAttribute(getStringFromWasm0(arg1, arg2), getStringFromWasm0(arg3, arg4));
        }, arguments); },
        __wbg_set_5012e78bd1a6c33b: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_set_a98a859696168913: function(arg0, arg1, arg2) {
            arg0.set(getArrayU8FromWasm0(arg1, arg2));
        },
        __wbg_set_hidden_79a025e92ce3d912: function(arg0, arg1) {
            arg0.hidden = arg1 !== 0;
        },
        __wbg_set_innerHTML_3a65fc95740c5a73: function(arg0, arg1, arg2) {
            arg0.innerHTML = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_nodeValue_b6dbaefeae55b177: function(arg0, arg1, arg2) {
            arg0.nodeValue = arg1 === 0 ? undefined : getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_title_9292e6702b058048: function(arg0, arg1, arg2) {
            arg0.title = getStringFromWasm0(arg1, arg2);
        },
        __wbg_speak_cb8a39c9fd7cf623: function(arg0, arg1, arg2, arg3, arg4) {
            speak(getStringFromWasm0(arg0, arg1), arg2 !== 0, getStringFromWasm0(arg3, arg4));
        },
        __wbg_static_accessor_GLOBAL_47606f218b307e03: function() {
            const ret = typeof global === 'undefined' ? undefined : global;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_GLOBAL_THIS_22ac21ed1560b23a: function() {
            const ret = typeof globalThis === 'undefined' ? undefined : globalThis;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_SELF_b39968026d1b6fb3: function() {
            const ret = typeof self === 'undefined' ? undefined : self;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_WINDOW_f2f01d66551f7b80: function() {
            const ret = typeof window === 'undefined' ? undefined : window;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_stopPropagation_cdaf541afe143dec: function(arg0) {
            arg0.stopPropagation();
        },
        __wbg_target_fc476260f713ed42: function(arg0) {
            const ret = arg0.target;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_then_422d77e2c6507bf1: function(arg0, arg1, arg2) {
            const ret = arg0.then(arg1, arg2);
            return ret;
        },
        __wbg_then_b17062cf4c443ea4: function(arg0, arg1) {
            const ret = arg0.then(arg1);
            return ret;
        },
        __wbg_toggleAttribute_a59ba4188525369e: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            const ret = arg0.toggleAttribute(getStringFromWasm0(arg1, arg2), arg3 !== 0);
            return ret;
        }, arguments); },
        __wbg_validPicture_1144d035cbbe6ee1: function(arg0, arg1) {
            const ret = validPicture(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_value_decd30a2d25d01f0: function(arg0, arg1) {
            const ret = arg1.value;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg_view_af3b38f832cfe0dd: function(arg0) {
            const ret = arg0.view;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Boolean, Boolean, Boolean], shim_idx: 1382, ret: Unit, inner_ret: Some(Unit) }, mutable: false }) -> Externref`.
            const ret = makeClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___bool__bool__bool______true_);
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Boolean, Boolean], shim_idx: 1380, ret: Unit, inner_ret: Some(Unit) }, mutable: false }) -> Externref`.
            const ret = makeClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___bool__bool______true_);
            return ret;
        },
        __wbindgen_generic_0000000000000003: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 1387, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___openvez_web_e115a5f0be375802___revisions__Revisions__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000004: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 1888, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue______true_);
            return ret;
        },
        __wbindgen_generic_0000000000000005: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 1964, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000006: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [F64], shim_idx: 1389, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___f64__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000007: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("Event")], shim_idx: 1888, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue______true__17);
            return ret;
        },
        __wbindgen_generic_0000000000000008: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Option(Externref)], shim_idx: 1025, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___core_37adf5fa73ae8b92___option__Option_openvez_web_e115a5f0be375802___settings__Saved___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000009: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [String], shim_idx: 1378, ret: Unit, inner_ret: Some(Unit) }, mutable: false }) -> Externref`.
            const ret = makeClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___alloc_b0db6b553fd57a76___string__String______true_);
            return ret;
        },
        __wbindgen_generic_000000000000000a: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [U32, U32, Vector(U8)], shim_idx: 1384, ret: String, inner_ret: Some(String) }, mutable: false }) -> Externref`.
            const ret = makeClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___u32__u32__alloc_b0db6b553fd57a76___vec__Vec_u8___alloc_b0db6b553fd57a76___string__String__true_);
            return ret;
        },
        __wbindgen_generic_000000000000000b: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [], shim_idx: 1890, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke_______true_);
            return ret;
        },
        __wbindgen_generic_000000000000000c: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./openvez-web_bg.js": import0,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js": import1,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js": import2,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js": import3,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js": import4,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/storage.js": import5,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js": import6,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js": import7,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/connection.js": import8,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js": import9,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/speech.js": import10,
        "./snippets/openvez-web-8ec9f1c5f9947655/src/offline.js": import11,
    };
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke_______true_(arg0, arg1) {
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke_______true_(arg0, arg1);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue______true_(arg0, arg1, arg2) {
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue______true_(arg0, arg1, arg2);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue______true__17(arg0, arg1, arg2) {
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue______true__17(arg0, arg1, arg2);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___openvez_web_e115a5f0be375802___revisions__Revisions__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___openvez_web_e115a5f0be375802___revisions__Revisions__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___wasm_bindgen_f2e45b207a2a13ec___JsValue__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___js_sys_9145ae1a5d5cf1cb___Function_fn_wasm_bindgen_f2e45b207a2a13ec___JsValue_____wasm_bindgen_f2e45b207a2a13ec___sys__Undefined___js_sys_9145ae1a5d5cf1cb___Function_fn_wasm_bindgen_f2e45b207a2a13ec___JsValue_____wasm_bindgen_f2e45b207a2a13ec___sys__Undefined_______true_(arg0, arg1, arg2, arg3) {
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___js_sys_9145ae1a5d5cf1cb___Function_fn_wasm_bindgen_f2e45b207a2a13ec___JsValue_____wasm_bindgen_f2e45b207a2a13ec___sys__Undefined___js_sys_9145ae1a5d5cf1cb___Function_fn_wasm_bindgen_f2e45b207a2a13ec___JsValue_____wasm_bindgen_f2e45b207a2a13ec___sys__Undefined_______true_(arg0, arg1, arg2, arg3);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___core_37adf5fa73ae8b92___option__Option_openvez_web_e115a5f0be375802___settings__Saved___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___core_37adf5fa73ae8b92___option__Option_openvez_web_e115a5f0be375802___settings__Saved___core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, isLikeNone(arg2) ? 0 : addToExternrefTable0(arg2));
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___bool__bool______true_(arg0, arg1, arg2, arg3) {
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___bool__bool______true_(arg0, arg1, arg2, arg3);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___alloc_b0db6b553fd57a76___string__String______true_(arg0, arg1, arg2) {
    const ptr0 = passStringToWasm0(arg2, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___alloc_b0db6b553fd57a76___string__String______true_(arg0, arg1, ptr0, len0);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___bool__bool__bool______true_(arg0, arg1, arg2, arg3, arg4) {
    wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___bool__bool__bool______true_(arg0, arg1, arg2, arg3, arg4);
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___u32__u32__alloc_b0db6b553fd57a76___vec__Vec_u8___alloc_b0db6b553fd57a76___string__String__true_(arg0, arg1, arg2, arg3, arg4) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val2 = +arg2;
        const val3 = +arg3;
        const ptr0 = passArray8ToWasm0(arg4, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___u32__u32__alloc_b0db6b553fd57a76___vec__Vec_u8___alloc_b0db6b553fd57a76___string__String__true_(arg0, arg1, val2, val3, ptr0, len0);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

function wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___f64__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_f2e45b207a2a13ec___convert__closures_____invoke___f64__core_37adf5fa73ae8b92___result__Result_____wasm_bindgen_f2e45b207a2a13ec___JsError___true_(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}


const __wbindgen_enum_ReadableStreamType = ["bytes"];
const IntoUnderlyingByteSourceFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_intounderlyingbytesource_free(ptr, 1));
const IntoUnderlyingSinkFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_intounderlyingsink_free(ptr, 1));
const IntoUnderlyingSourceFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_intounderlyingsource_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

const CLOSURE_DTORS = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(state => wasm.__wbindgen_destroy_closure(state.a, state.b));

function debugString(val) {
    switch (typeof val) {
        // primitive types
        case 'number':
        case 'boolean':
        case 'undefined':
        return `${val}`;
        case 'string':
        return JSON.stringify(val);
        case 'bigint':
        return `${val}n`;
        case 'symbol':
        return val.description !== undefined
            ? `Symbol(${val.description})`
            : 'Symbol';
        case 'function':
        return typeof val.name === 'string' && val.name !== ''
            ? `Function(${val.name})`
            : 'Function';
        case 'object': {
            if (val === null) {
                return 'null';
            }
            // objects
            if (Array.isArray(val)) {
                return '[' + Array.from(val, debugString).join(', ') + ']';
            }
            // errors
            if (val instanceof Error) {
                return `${val.name}: ${val.message}\n${val.stack}`;
            }

            const toStringOutput = toString.call(val);
            // Test for built-in
            const className = /\[object ([^\]]+)\]/.exec(toStringOutput)?.[1];

            // Failed to match the standard '[object ClassName]'
            if (className === undefined) {
                return toStringOutput;
            }
            if (className === 'Object') {
                // we're a user defined class or Object
                // JSON.stringify avoids problems with cycles, and is generally much
                // easier than looping through ownProperties of `val`.
                try {
                    return 'Object(' + JSON.stringify(val) + ')';
                } catch (_) {
                    return 'Object';
                }
            }
            // TODO we could test for more things here, like `Set`s and `Map`s.
            return className;
        }
        // Per MDN: 'This list of values is exhaustive.'
        // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#description
    }
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    if (len <= 12) {
        const mem = getUint8ArrayMemory0();
        const end = ptr + len;
        let str = '';
        let i = ptr;
        for (; i + 4 <= end; i += 4) {
            const a = mem[i], b = mem[i + 1], c = mem[i + 2], d = mem[i + 3];
            if ((a | b | c | d) > 0x7F) break;
            str += String.fromCharCode(a, b, c, d);
        }
        for (; i < end; i++) {
            if (mem[i] > 0x7F) break;
            str += String.fromCharCode(mem[i]);
        }
        if (i === end) return str;
    }
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
        return null;
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function makeClosure(arg0, arg1, f) {
    const state = { a: arg0, b: arg1, cnt: 1 };
    const real = (...args) => {

        // First up with a closure we increment the internal reference
        // count. This ensures that the Rust closure environment won't
        // be deallocated while we're invoking it.
        state.cnt++;
        try {
            return f(state.a, state.b, ...args);
        } finally {
            real._wbg_cb_unref();
        }
    };
    real._wbg_cb_unref = () => {
        if (--state.cnt === 0) {
            wasm.__wbindgen_destroy_closure(state.a, state.b);
            state.a = 0;
            CLOSURE_DTORS.unregister(state);
        }
    };
    CLOSURE_DTORS.register(real, state, state);
    return real;
}

function makeMutClosure(arg0, arg1, f) {
    const state = { a: arg0, b: arg1, cnt: 1 };
    const real = (...args) => {

        // First up with a closure we increment the internal reference
        // count. This ensures that the Rust closure environment won't
        // be deallocated while we're invoking it.
        state.cnt++;
        const a = state.a;
        state.a = 0;
        try {
            return f(a, state.b, ...args);
        } finally {
            state.a = a;
            real._wbg_cb_unref();
        }
    };
    real._wbg_cb_unref = () => {
        if (--state.cnt === 0) {
            wasm.__wbindgen_destroy_closure(state.a, state.b);
            state.a = 0;
            CLOSURE_DTORS.unregister(state);
        }
    };
    CLOSURE_DTORS.register(real, state, state);
    return real;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('openvez-web_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
