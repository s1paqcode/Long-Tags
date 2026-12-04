(function () {
    "use strict";

    /*
     * Long Tags · Made by S1paQ
     * Plugin for Endcord (Android)
     *
     * Your own long tag behind your name, like Discord's OFFICIAL or BOT tag.
     * Everyone can only wear their own tag. Every Endcord user with Long Tags sees the tags
     * of the others. Regular Discord users see nothing.
     *
     * Open: slash command /long-tag or Endcord > Plugins > Long Tags > Settings
     *
     * ===== SERVER (Firebase Realtime Database, project only used by Long Tags) =====
     * tags/<discordId>
     *     -> the tag this person currently wears (public):
     *        { text, bg, fg, outline, outlineColor, iconType, icon, link, imgRef, uid, updated }
     *        iconType: "none" | "check" | "lib" (icon = name from the icon library) | "img" (own picture)
     * icons/<discordId>
     *     -> { uid, data } own picture as data:image/...;base64 text (only if imgRef = true)
     * users/<uid>/saved/<tagId>
     *     -> your saved tags (private, only readable by you)
     * users/<uid>/active
     *     -> id of the tag you currently wear
     * The database rules make sure everyone can only change their own entries.
     * ===============================================================================
     *
     * A copy of your tags is also kept in Endcord's plugin storage, so everything
     * works instantly and offline.
     */

    var NAME = "Long Tags";
    var VERSION = "1.2.1";

    // Public project address of the Long Tags server. Firebase web keys are meant to be
    // public, the database rules protect the data.
    var SERVER = {
        apiKey: "AIzaSyAyE1AUW9lc4VE0QB4t1RzGzXn8FIabZZs",
        databaseURL: "https://long-tag-default-rtdb.europe-west1.firebasedatabase.app",
    };

    var vd = vendetta;
    var metro = vd.metro;
    var common = metro.common;
    var React = common.React;
    var RN = common.ReactNative;
    var h = React.createElement;
    var View = RN.View, Text = RN.Text, Image = RN.Image, Pressable = RN.Pressable,
        ScrollView = RN.ScrollView, TextInput = RN.TextInput, Switch = RN.Switch;
    var patcher = vd.patcher;
    var S = vd.plugin.storage;
    var log = vd.logger;

    // ================================================================
    // Constants
    // ================================================================

    var SYNC_EVERY = 90 * 1000;
    var MAX_TEXT = 20;
        var MAX_IMG_CHARS = 140000;   // about 100 KB picture
    var SNOWFLAKE = /^\d{15,21}$/;
    var HEX = /^#[0-9a-fA-F]{6}$/;

    var C = {
        bg: "#1e1f22", card: "#2b2d31", card2: "#313338", line: "#3f4147",
        text: "#f2f3f5", muted: "#b5bac1", faint: "#80848e",
        brand: "#5865f2", green: "#23a55a", red: "#da373c", neutral: "#4e5058",
    };

    var SWATCHES = [
        "#5865f2", "#3b82f6", "#0ea5e9", "#06b6d4", "#14b8a6", "#23a55a", "#84cc16", "#eab308",
        "#f0b232", "#f97316", "#ef4444", "#da373c", "#ec4899", "#d946ef", "#a855f7", "#7c3aed",
        "#ffffff", "#d1d5db", "#80848e", "#4e5058", "#2b2d31", "#111214", "#000000", "#c9a227",
    ];

    // Icon library (Lucide icons, ISC license): white PNGs that get tinted in the text color
    var ICONS = {
        "badge-check": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAH+3coX4OkmJQW77ItEFmkVvDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABLElEQVQoz2NgwAf4wksfoItx2f///3kBmqD/fyD4gizCtvzOfzA4W5UAFwwC8j95tOgDKVWYWDZIkSEDgzCI3gYV3A9SKMDAwAhS+hsixgrUNLMRxJKYCTQoACyY9P833Hi2/f/VwIz1UBqq4heYrofqgJr1HUzf/z8BIcj5/y+YPg8XZNcR4Pz/B8Ri+f+/Ae7XAo7//x2ArH6wG6HSBUC3gmyyB3kGqvCzANBbn4HhiKzQEOytBxA3MB4qgCoEUQFA+R9Aa4FBCVEIsqMAJvjfAaoQLAjRbv//M1QhWDvEIlBQQhSCLYI4CagUqhDsJKjjhREKf8G9yWgPUQj1JjRAGGGh9Ad30GENZKzRgTXisEYx1sSAPdlgTWDYkyLWRIsreTPwhbg+wJtTAPKZ6QhldyZ/AAAAAElFTkSuQmCC",
        "check": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHgPgqaUE3aM6Io/0O8ZbhdZnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAgUlEQVQoz2NgGJqA8c0GTEHh/z8xFdpjERT+/78BQ2H9/y8J6ILi//+70U4h9zkBmBu/KsAE5/83hLkxiAEh+FkAXSEDx3+wUhSFDEz9/z8vwLBa4/9/Kww3gpQuxHCj6v//xigmgpXG//+PbDXcVExfA5ViKAQpbcISi3cZhgsAACGpSyCSjAEWAAAAAElFTkSuQmCC",
        "check-check": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+x7dVwalVF2p5UqRxEDjogFTAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAtklEQVQoz2NgGJKgajWmGIv8L0xBx/+/sCj8L44hWPj/YwO6GLv8fwkcClk3YVGo/PEBhkIm+/8JmAr//29gYLp4AObGjw5ghd8YGHhABMSNIhCFU0GCEDPgCn8GwNSjKoTRcKtBCqEMhNVTIdaCWCCF0QpQo6BK/wJNZLUXUf6PcDiQDbSa+//H9XCFYKVAE5nk//9H9qEy2I2O/5EUgpSKQJyagBxq0QpgT33DEr+sCkMsQQIALvdn0CYKEnoAAAAASUVORK5CYII=",
        "shield": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKv457+UOCUGF37USlzvyb1UAAAACXBIWXMAAC4jAAAuIwF4pT92AAABHklEQVQoz2NgwAvEEjHFlv7/H4Uuxuv///+XC6hiHPr/geBrA7LYRGWgCFDcSBIu1K1q////5w3cIDJoB9Q4e5DWcAaGUhD9GWLwFBD7LIh1B8TyBAvWA+1Nh2gqA7rhO5gl/z98Acx4rtL/H6GCCgh3MA1bwfv/AxCCrNAA6f9/ACHI8/8HmF7/3xIhOPn/LzDN8v8vQvD+fwcwzfb/G0Iw/38CJI7+f4ZHLYf9f0gccZ5HWM/6/w+UJf//N0xwP9SZIOn/GyAs7v9wTVz+/z+Bo45L//8XeBwW///vB6Kf/P9vDncHOzC6z03gfANMAAUI1/UAU4ZbCpA4hZTqODf/BwPrCSjpMxkkZtaAlmqBmt0a0NM3p1jeBLwZBQDhwbSG0q6rrwAAAABJRU5ErkJggg==",
        "shield-check": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVazlHfjCCJEwS34+odbh5UZ+AAAACXBIWXMAAC4jAAAuIwF4pT92AAABWklEQVQoz6WTP0jDUBDGnza02lIRpNjJuuhaxYLdmsnFwT+LiEhEXATBiLhbnNy6KG66ddMOOrs5CZ2cq6uL2BJF1H7eXV5NXipdvOG9yy93l3vfuyjV07LlbjYHbEVZsgS0Lkw2mAfZWyXM9iaAJvHl0V80P+kAXi3F6+a1Ludw6rZSp7x7fuF99p/Zu2RvVmCdvnvsJ51RD1/i5bBjd8pbd3jVcDzoo/8f8P4PmMZhN2xgsQumgQ0DJmeGKbBlGzCGJQosqAj0djnQgH2sVCHUZ53qqwwkUMW1IOd4VBzKgWoIHwIXsEJrpi1SHeBdYEwyrKo8XGFK9gF8B4I06KhyR/ACkR3oy38JtIujrb0cPjvwVrfJr1HzvRRroguV0JSqVt4/gdgJMM37CLAajBdd95ObGKOjVozhRPEIkRG9gdiaG4bWA7N125xai5KLdnS+E9my2/NH+QFgxs5pS5btGgAAAABJRU5ErkJggg==",
        "shield-alert": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKuT5/c4GCXGSte7flzZKx0DAAAACXBIWXMAAC4jAAAuIwF4pT92AAABOElEQVQoz2NgwAuEDTHFav7/P44uxuX///+XBahiHPr/geBPA7IYoypQ5Pz//0ECcKFezfj//79e4AWRk25AjYsHaZ3GwJAJor9CDGYBsXeBWKtBLAewYD7QXjOIpmSgG76BWfL/pxXAjGfP/P8RKqgAoorNQSQTquD8n1gE//8fdIL+X7AILvFCFlz//wAiuHmgAdL/fwNCkPv/DzBd/z8ARLElgEjW/9+hkr9AlP1niFkQbcz/wdz4r2Cp/waQOPr/tQEWdBzx/6GRvx9sPTiQef7/htoo//8vzPL7UGcyMHD+/38BwuL9D3czu///T+CoY9f//wUeh6n///uB6Cf//4fBvcEGjO59DAyvgQkgAeG5TmDKcDYBEtORk93V/2AQi5o+TUFiwQ1oqRao2bkBMyPY4c8oAMWEyXnI9DWoAAAAAElFTkSuQmCC",
        "shield-half": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKvnwPfTI0U0BxaFl2QFMbQMAAAACXBIWXMAAC4jAAAuIwF4pT92AAABIUlEQVQoz93Tvy/EcBjH8S8ujh6rwXIG5jNLODERm42Qusl2OpkkDPYzsEmciL2DnU1MJGI2iNup+hHkrc/3aa+9Su4P8AztN6/22++TPJ8a07Va9b92Dot5G6hCsNtpxQpRve5n7WQCW0ujbdoedyEEuc5dqfW48tICHMg91A+fyrpmwIzIasricXTutRE0R1EPnxbLzPtG0ZT2eI5xzCRoev8tNphNscCHxR3WU+zn3eIFKyme8WWxT3coNpi0OMxPig/c6sgJvQSLLjojZ9Meb7HAWzziMt8J3sRtymMuFYfQnmVaVV58wVKFwE8icggzgo+w3M7NYDTuGkRZCDIR2yKujUzqnCe11WZHPu/F1rxcau9g2svn22nVm11/lF/pe+1p3FdlzgAAAABJRU5ErkJggg==",
        "shield-plus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAUavkv5Q59yQG1BbrgF/Qrg2iAAAACXBIWXMAAC4jAAAuIwF4pT92AAABP0lEQVQoz2NgwAtEAzHFtvz/740uxnj+//8/AqhiHPr/geBLA7LYRHWgCFC8SBIu1KtS////9wu8INLpBtS4epBWNwaGFBD9HWLwHBB7IYglBWKdBAvm////OQyiKdX+//9vYJb8f7cNMOO5U/5/hAoqINzBRISgsCEWQfvPWAT//ydfkNEe5JnPAiiCzP/BwICwIIb2/P8OCItYoAHS/38BQpDr/w+w4P7/lQjB6f9/gwWZITog3pQHWgYCrP+/IgIk/n8AJI7+f4dHLUf9f0gcca6HWA+x/BeUJf//L0zwPtSZIOn/FyAs3v9wTdz2/z+Bo45b//9neBym//9/DkS/+f+/DB5bbECfr5vA+Qro+wREHHYBQ+PoHSCxAinVcT6HBF3tBJT0GQ4SK21AS7UxQAMa0NM3p2jcBLwZBQC9OtoanEPltQAAAABJRU5ErkJggg==",
        "shield-ban": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVe2qDB/Ylko6L7rGhW3x5TAxAAAACXBIWXMAAC4jAAAuIwF4pT92AAABXklEQVQoz32Tu0rEUBCGRzZ7Yb0gIm65CoKXJj6AaLQWTGWjhRaCXVxfQLHQUrBe2LyAaGNtoRZ2IthYLb6AGGWjLvo757InyQnsKc6ZfGHO/PNnQtR31Rp5tglc26ziAtFRllWXwasbptkKs+4N8DFu0Oki56I9wlt0+6xYQWTigagpTn3xuoj3RHQiomkJW/z6RSVdBMC3jOopMcUm3nsQf72iBQM5aT8Hl1ihZ8OFY+AuB6suOqENaQOYy0GHGx+1IZWB3xykNyUrCwfYPM+GdA7sJrCFK9l2gCikQW3IJbbluQbMUgk/2k9locPfpL2KT/lQwpdqcRiIz3RaGbG2iGUF2q8K4CcfH9rvQJVXsjo6rKsOhSxXyyQaAh5NqcnkvTKeRUU+JVdNiXMMmE/Gi6vueDQB0ahZWyxl5om3+/TYvcp5Mip0rUPBYj87tcUDvsC359upNby+P8o/5gjn+ahZ77wAAAAASUVORK5CYII=",
        "crown": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKkW+HAp3Ie6PsuU7QZlGUwJAAAACXBIWXMAAC4jAAAuIwF4pT92AAABT0lEQVQoz62Sv0tCURTHj4mmYmEUNBaNLdocDS1BS6+tUYfA0ZYc0z8gsKE5pX9Aoj/AxpYoaI1qCKKhIXlmavLp3PfD98AIor7DO+d87rvnx71X5J+0sz/OYrA9BtfgdgzW4COI5u9y+o1aYDvO1ZlIyqKsfppuhQt1itgNScCwIbJLJ8+G/vMAVQNZF8ly8ExbZA4DIxgTh4x6hZiJMjKtFWi/MBBpcZLVwH4UqXMMLd5EFhjAJj0tl2dZk3MkklQzPKWjsMR9USPtIKWm/Mq7win60bqzrJt6uSY36k3oeJHDgoHxy4yOu6hexBQO1NKOdFjIBcyP3DVP/r6acxCe0t4BNtkL4CR9xz45nXkqseXYpNukq7wZzbmyXgDr3vXFsZdGsii4qxVC6o7yhOTnT1gBs6t+9pWZkWZ//95Ww4XOPXgdhp8/wW+3/0FfKOkCwQ7lu68AAAAASUVORK5CYII=",
        "star": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA2LI0CohV7kcaJmSjxXbU9W8vAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUElEQVQoz5WSIU8DQRCFp9yVlJYQFAmYQ4C+hoAihAv8AQICSVHIU2AIBQ2m/IPD4doEAQKBR5xAgCuu+kqApGnzmNnt3V5ukyaM2XdfZt5s35ZoYm0c2My5/K1bsATMWzAEfizoAUmRTYOrYVkOY8s0xKBtmXp4mS2asmVULZje9zAkitG8HgP3Zp+vgwFRm49k9SlgeAhVn0RzWp2OLwg0ZaindYPKcly8tgTOPL/L157MnK2blbsn4uR6sthUjIQ33QErhu0AS2LkoR+kzPWRRCJuc63cuKiEtOYcW1px65VWlbRRtS5rNZU1Em2n8ZbwRRNhaMZN+Ef8c1WV8Z1BHx2izQeimrkcP1CdjoEFcswzuUCwJZl9iEr/W0jWdLxvMqOrpkDfV0eH0p3CoqqvYzewz2OOn4Mcw0glUulm0RA9jtKUuufmEUzy9L/6A/mG1m6CbLgiAAAAAElFTkSuQmCC",
        "star-half": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA1rNZCYoz90glcBei5cTZC4ZjAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA0klEQVQoz2NgwAtSozHF2Or/YQoy/v+OKWj//yumoPz/AxhizP//T8Bi5B9sRv4k38gZa9GM5O4KEv///38limD4fzBYgCzGARGrQlHIChK6d2oDiiDX//+XU9AtZrmPzS9z//9XwRDklP//yQFDdCM2pdxApQzYlDZgU6qAqTT/vwCRgvbYtMf/D8AU1P9vwMCQbIIqeP9/AkMjWhCw/P/v0PcfLdmw/f+YBwzUT2hR+R0ktgQz8D+hRTFI8FMCmouAcfcPM0TW1jVgSe8ODGQCACmfcjXMDjv/AAAAAElFTkSuQmCC",
        "sparkles": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAl0vYwX8naAf0HKxXN+p1hoT5AAAACXBIWXMAAC4jAAAuIwF4pT92AAABUUlEQVQoz2NgwAsUhcBU4QUkMcb//wWAFPv/WUiC+v//fwJS3P//IAnK////kYGB98j/j6cQgvb//38GS/3/CTeVA8j738AwH0QJwAR5/3+2/3+BwR8kWAATZP//ez+Qt3Df/y/bkVz0NR6kD8V2lv+f9P87gCT/IgQ5//9a/38CAwOXpwBCMP//A77/39B8fv6/AwuKZ4Agx/5/AOv/z8cQIr2FnkDXJbABiSniN8BCTMIgB4M8Lg9mGCowwJj/JRgYGv/DpJnAjCdhIE2pfmCOAihwP2/Vghm/KNoeFCBYBbFqx2oRdidhdTwOb+IKEPSg4wiZLIUIZChYDIzpA/DogAJQrE6DRxwEMEEcCY1iKGD9/7sdmGCgiQEe4d85/v+EJRt40vhc/f8LLIFBAchz/7/CkiIMxAMFLeCJFgpa////sgCevGEgXVQBKSPgBADWOxMeCE8gsQAAAABJRU5ErkJggg==",
        "sparkle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAk0sj2cDvngc0ZFqtgHx5GgyWAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA6UlEQVQoz2NgwAsUhTDF2P//L8AQ1P///xOGYP3//98xBP3///+CLsbxHwga0AQ5/3/x/z8BTZDr/5/z/xegCTL+//f+vwCaIOv/T/r/A9AE2f5/tv+fgCYIFAGKownu/x/A+v83qpi1//8LvP+/bEaIdC4MA7rcgBlIpErNAAsxlYA88/8jA4M8mOGuAAkJEJBgYGiEsIDhwgRmpF4GabINA3MUgF75/+WcMsx4ozfA0BLALohVO6ZFH3E5CavjcXgTV4BgDzqsgYw1OrBGHNYoxpoYsCYbrAkMe1LEmmjZ/2O4CEdGQAYAo+vNd/tZwqgAAAAASUVORK5CYII=",
        "gem": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA0Qml91/rEDN33CCLu0pK7NomAAAACXBIWXMAAC4jAAAuIwF4pT92AAABaUlEQVQoz6VTP0/CcBA9S0ghKCE4OSExYUa/ACtxKd/AhJVEOxgnBwbiav0ELiaO7eSqmyN+gzK5GkJBRfB597sWgRIX39A/73p3797vSvR/XN4hxvFzwhV8LDANYrKKJZRjsrFMjpTLAkcUop7BnA6AliF7mLoFoJsDAquCpnDmvo0hUQVP5gsmM5JRw5joBG2pVSd5HOm7Rhpysc5wr5lao4qJS3mk4NFWmixtJjemc6MyWQ66RDlE+9qI1cxEiCfdWVxfJIn4AUdKxOXHVFTxto8OneOL6BHvdKFj8rhz2sEn0S1e2C1jiPT38hxgwpNnNZSjBUSu7SCQLIXUqaCVxdCS+grp2BfnZ0ZJDNZ2jXYNH0bz4jijK3y/oeMsDpMP3sEuZn0cIgp+V4Tdx9RHaEZMwA0cINIRE/CohtQRE/TUyebK3uUTe1cQCjdfW9EHITtrZFEaDda3+RU4Ta24fbPn/vkP/AAenE9pgNr90wAAAABJRU5ErkJggg==",
        "award": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAiT0XKuYK016ht8X1cFGzpjgOAAAACXBIWXMAAC4jAAAuIwF4pT92AAABWUlEQVQoz32Tu0oDQRSGJxfX9YpgE6vYaBstBBFBu3QqCrZZBEvBIpUgSfABjE+wgoWlPoERfIBYaamFnYVEXcIm0c+ZnWQyGzCnmPPzMTNnzn8YIYbF6tzF2SB7R8ZdnK0RxZXN0gUNg00LrkA7U6nBXp85JVpyT/qGZh9OwYzKCXg08JBQC599Az940GKdXwN9fVqdDw0sMa9F0qpUYEmLFIGBdbzu2+gM31njVYtp2gZmqWoxTsPAHJ8DQsYEQXRpqsStgUnYVXmB3oP1pcwKsYx1pSoAJ9dyubSgQzc8exw9aI/DpSln0SpRtmCChrP15mV7FnYLReaexwqN8K3SNjsW3OBepUm+LJjjWBwsilGrdSFeqLqFoDzGjwV9nmSn4ZE1N+Xys3r6qeWxGhJ0omWgy2I+3qf0k9BzfGw/5c6O7NqtxxzxKaqUj1V3M5GRTqX8/0/5A9J40CD7fAzlAAAAAElFTkSuQmCC",
        "trophy": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar0Dp7STCZs5z6OuoBiejLoAAAACXBIWXMAAC4jAAAuIwF4pT92AAABVElEQVQoz6WTMUvDUBSFryWxKRWxgzgotAR0Ehw6WKdmURyjuOhSEfdW3ARpoO4WxLmTOEnaf6D+CcGl/gUNVlsox3fzkpeXQCfvksPHzc3LOfcRzSrj3o7q2FFwD6rOFWwk8Dt6d1CqJzAorfKEK9alqFg/EllhWzwobPZoEVmID8phauvQHqIi4CfpkMr/hwviJ1KwgWfKAwc6XAZaRE0+WmSOwXokRIdFX8Ii6xoLbu1KWOBGj1X+tYlTCecx2mxF428xlqKHX2WyiSAcWqzDVVDYt8PPOwRJRtQGHm72T4AfLc5CnEZXD/lSsu108kNmUye9D2VUq8KvLKzksvDah2ti8qYzkz/MR3A12BM+OIZwZqzBOiZHRLs+goRZmIR+WT48BefwJcUWluKDX6xhKvdriJcVJ7uyydq201Aa1UnDmozw0H4/k/dg48le78+4LX8mliH0OD4YSgAAAABJRU5ErkJggg==",
        "medal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVeWqB4j0FGZFzLcwIZrp55yGAAAACXBIWXMAAC4jAAAuIwF4pT92AAABlUlEQVQoz32TP0vDUBTFX6Glf7SlgoOTDhbUQQLWWWsnB5FO4qSToyT0A4iKzga/QBf3+g2q4N7i4Koi4mzE0H9yPPflJW0KepY8frm59577bpT6Q/m3cqSNjoFXGFM3YFnE5Gr4GIerwpJNwD+b0ZqzgX6FMCWva0Gm6NzG4BDDALbx3dLnTSxV0Q9gC6U6vniw4LL+q6Sch5w9QhsOI4wGKg2fsMnMzyH8Ya2+9nOspkJ4q560pyozJy0slstr8CpSlzAjzhr4VGoBPfF8qnTSG37vOWmLX+dMd21myduopeB3WCHwUYDvKJqiHcXoFw3TjGI5qsSGGKAl1s8FLot5M/kqBrtBm+s0b2ACaAawDxTDmxPrRw87e9p8qDZjeIt5xg8jWAC93buqDtOQboqpMqzL5M5oG+BXcpxj0kYnglnmZwqp6EYwQZichNMyGoFN3I0XcpTlBc9Ick/XK+Z+VLR3PXk0wp0zI/EvlNq2o3GYbfT2Ly2MFR/tbTe24QlbmF+M7/0Jqf8x+TdsHbzPqv/0C5jvQj332fo2AAAAAElFTkSuQmCC",
        "flame": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9GYK532fJTnWT4kVscKbAtBfAAAACXBIWXMAAC4jAAAuIwF4pT92AAABQElEQVQoz62SsUoDQRCGF4+YqNFGBBvZRrGwiIIIttqJcNFCsIoQrA36AN4bKIh1UthrbxEtBQutLPUNwskZjUo+d+/2ztsNWDnV7Mc/O8M/I8Q/xcXGIBsiGoQVCFxWAvZcuKzg+mB1yKsLm1wTLTpQci+5slmRnqjxacOymnKVMHDLg5Jk2obPPOgJbOkJ72IMRzrCl1CtbGnsRwE2Ldd8GlrazeaRke7UEvrXloHDcCM68bPDi4G3UB9Fl6shvg28hNCnr9OJzKo2Oj50WtCTxXGAVNpWMlk3gwt++CRs2KZaPkrS3/KKMsPEeNbomMkULilfUjPeUljjVKQfhQ2zFUnVQM/nLMnuchut0IulxWZu98qRKaXwtvKn43VgZnvuEfq5e1jBRD2/jdmErVl783Y1O3eP6XBnf/7P8/8BGEKwUYk+J5cAAAAASUVORK5CYII=",
        "zap": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAChLMwKePUvE759C7Z13W3jxfAAAACXBIWXMAAC4jAAAuIwF4pT92AAABHklEQVQoz4XTv0oDQRAG8NlAIglErkgRMMVBwEoI+ALiE5jmIF1CGquglYdVuCJ17AQbbS0k+Ap5Aa0srHwG/8R4zefuzJ1xd4psNXz8brIzdyHaci4mkcoOgPswqxwBeUi7sOdZwc8hRgoenwWhg9EC5wrWsY4UrOFLQWrgW0Ga4k5B8m8k0MxxpeAu1ml6GXmQam5OPHiwCIvxjUCqLDjMOKwKJNpPkmSAH657AuXsFeEUj3+ZOcE7F7eY2efGXLeAPhdt7p/HAj+kVVOuMhJ4WDR6LUMH47L7dZrO8eZBd+zSYzJPG0g8ol16x4e89BDaATIF3dIVdEtXcAf5/zuWP75qhdDdSEEZP4Bk7JsIIdENsFTfu3k53fY3+QVmnbtJrhLxigAAAABJRU5ErkJggg==",
        "heart": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMABtC+rA2RGN8m8GlXTkf6pjycAAAACXBIWXMAAC4jAAAuIwF4pT92AAABRklEQVQoz7VSPUvDUBR9AVMpVQi0OLk4iGMQdOkSizi3qD9Atzo1dBJnUQShmUQcXATFKf4D/QV+bYL/QUhCCVU53ntf+nwRRz3Lefe88859eTdK/RfO7yOm6uuLkapdIN9R6iQGLiOtOT0wtmeEhh0R+1Ig8TUvsOZScbEacz1aalIQWyeAY0/NDqh8UuoZWCHxDRnvbQJr3KCNT6IAc9Kue+Ax15HSfYDIvrLUNd6xEeBGVfBeFm+xRc0/yuIDtf/VWcGwLPZInEbu2ZozwKNyY+pmoYZRh+3XtngmcXtIrPOOjyvxY/FbbECntZEZK71HJot1oGUZ52Ux6RsrGfNQL3dNah04LM6QNZVxuYExyuiWmTeKsalidkloaAxt6dtGCUtCE21Zj06LZNtKSL3y0zZYbP34GelbrCcYY6q5f/dHf/sXAFS6XeJ/DEEAAAAASUVORK5CYII=",
        "heart-handshake": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMACSWQXxfM5q7xSL7YoIIMWFsEAAAACXBIWXMAAC4jAAAuIwF4pT92AAABj0lEQVQoz7VSPUtCYRQ+NzXKUowkgpYLDUJL6dKorRHkFEQ1NDhfKKJoyJoaGqKCFgcv0dIUbTkJ0a4/QLB+gYTiR2pP57zvq6StdZbznuc8597nfBD9ly2s2uJG7u/60Mgy0IgRzaeBfVtjVhxi0WnlqiEFbqgAdUf7lCIWgMxFVuLWcw7oCHUMeA1RmFOdFbLWgFMGH9GU3CJwJnWX+GSXx64oSOsczaDNESAqIppoYq9kyHLQJX/pNiaVCfLgi8EgUCTW20pQBUsUQI3BUSYGRFWN1jmtwXF8UFlpTwgYRJXBSdR2gOMwU+N4Iz8aDKrShs2ikYVLVpb/Rj5pc4+YwjnWG8c1Ux94IrbqT6nZRJ1TvlLmXbRPAAfsvL1eOJOLcmeuPMtoGjCopkx6BD2qR8CiLiqYAZGPl9Q1VdvAk35VkHF73y+gzdStmylHNA9QKzjUszVUB/WkTK6vw2w5xV2Y/Rqz8ugkea0noZ/HNAe8RNQeB6lsV0N3N6umPgTKlVV/naj//Mj9o2v/Bmi2ATMj+sYmAAAAAElFTkSuQmCC",
        "heart-pulse": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAWQbWquvGDRgouJGeRYFLL84LAAAACXBIWXMAAC4jAAAuIwF4pT92AAABe0lEQVQoz7VSMUvDUBC+FqWWqjR1VUyhiOjkpE4t0smlDtJJDLjo1oLg4FQQXC241qVYHCuCg1PrP9DRqS7OpcQETa2fd+8lbeysN+R7970vd/fujui/7GqhKhB/fhlS8XvAeSCqWcBeVXPRFsTuVhX0y4o8Vw7crMYN4WLsFLct8Z3rBmCLdAJYMynNV3aKaA7IMdmBJ3enwI0kKGDAUMKBSve2bwouweV6gGq4ZOVH4AX+svo2kaQEvgONVRfo4pam0fNJ/7SIdoiclBSanEXfJzvAE0MLrzQDR0pJFCtdVXfU4quYhUfDMLpol4CeYczDKYtc26ePKtyFf7YD8kM3JJCoVnFy9Xgnn88zMagJqLroGNiSh2CHKAOsK3IqC8+U0DlpnF3RVZ8BdX4ZN2LFn4aWumVuWSXWHAqV9JAK73QyEvLsSnAr6RTDSEi+hH84Cs1ABVOhw5PhWW5e6nn+krJ55u+9ywhZH1tGfgu+zPEVjTR2k3+07T/zRQnPu+nEDgAAAABJRU5ErkJggg==",
        "thumbs-up": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaoreb7j9god0WehRpEbxc03AAAACXBIWXMAAC4jAAAuIwF4pT92AAABI0lEQVQoz4WTMU7DQBBFvzGKAoQI1yghspSOwj0FiAsYUaQNLVVauqRAovUJEOIChpIOIXrECXIGArZJAnx2xxHgHQG/Gj3vfP0Z7wJ/6vw+0jDlJHGZR/LYhasGzkYO3GJGXinLzgMvlGV0xlfXcoIap67lM9TJlLcY80hZIjYfqpZvQN+JZC0x5Pf0K49Be2A6fRZBELRkAX5qBmQRYZkiWctYyhegUUK7lvpAqj1gbQEzCXPYtQWwHxp1yQRN0+mZGb/U5waW+PQ/rNu0LlxnDgWb/NCwxncNd3miYcwDDWV/DjSJEgU9zqBgwyZyoSRyoSQy5+c/YcwO7Grz6zazoNTmUP6oz6ryUdlQ0VxcTiusWNyHnbuwdxmW2r759aF8ArA7+r3y5U+lAAAAAElFTkSuQmCC",
        "hand": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVasqFLmT7nXO30NioYiDwNxpAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUklEQVQoz2NgwAdYjuU4YAju+v9/NboY838gMEAVs/YECU7ZjCx2HCjyox9I1CDE2EDKAlhBZAJcUB7EVWACkb/hgvH/S///n8D5/3/4/1/TZ0AF1/830P+/gOv/J7AbpkAE//9n6AcJ/mAACX6FC8qDzPwIFvy/AUPwiP7/BxiCIBbVBC9w/P+MJuj+X4ChdwND/Xeo4NlYoCBzN1g6/xtE0BXkXlgocG+ACMYjC4KDTIGBB+wzB1RB3v+fNv3/vwRZ8AIDJ9Ah6/9/Qwj2A/3O9P8vAyuyYP7/BpCZCQzpUxCC84EuBhLf0BIA0FZz5ChkAFoMCnnmehSl9sBgAQIrZKUs6/9PYEBX6gmLIqCpITBr1v//B2XV///eAmHdByYfqDzQ1O9xPYKCbfOBsQ4LBhZwSEEAwk6OepjYbCTX+a2HiAWiJu8Tb5V0X4jgySkAYYMMFLFPIogAAAAASUVORK5CYII=",
        "hand-heart": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA963e6oksHQxNc5o9XswUgjGDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABY0lEQVQoz61SPUvDUBR9CDamqAi6dEqJi5vioG7ZioOQ/gINqLNKdc8giCDo4NJB7D/QyUGHtuBu/QXaRVwcXhqXVnq87ysvfoy9yyUn5717zrmPsRHVxObcx9n87N0P8BJACPBqDpv0oOozB07DVGTBa/RPmng7DXFrwS36cO9j+vlqwSY6sp9jJs9UY5+wZMEXrMu+iLIFj5GIVgRaFqSvBWo3SOMMc64CJDEbI50rBnMDIXuNxgFDAz5LL+kReYfWxqa0Q/LfaGptdD33fV9EUiFtZTO5RG0P6EVOgIYhXkgzWGXb4DKmcUEsiuPD/UKIvrbNW8SmemePENE53QdgQ6REN8aU/0CdRUq3tOV62pIowYrwWa9HzPXUikgCj3LGlJ4DZAnuQo9mJCKhl6A3rH2zGlFr2nwpi5KSDBXWs6kbGl/u2E0QFYP494M7RP4F6Cp4+Pr7Nnf+A51ulY2uvgEwovH1y0RkoAAAAABJRU5ErkJggg==",
        "smile": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHGrGngr31+pZfLIRkE54EDDDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABbUlEQVQoz4VTvy8EURCeXS4cFzYhJFfINQqJ5Ch05EhWKS5IFCq1YqkVp9StKDVLqUGD0oV/4EQtTquSPdlbRD7zfqzdTfbOFLPvffvezDfzzSPqYsaJbZ9baaxYA1v7LImNOpAWLMWYqTFGSxGWu+PdwtTxE//7rmrwgaNNi8U9R57XBysI9S3TRUsdHQRmo0gjwJVclONAIrwvaTuYi4msIxAl9CJMVGK4WOTPmLoQWRnb7C+xSzR02NSuD18M1sB8+nGgnYk2B0FQJxrGu3YFBxbl0aIkSBU0aQA/vOrBjHb0glNmJJIbz5Z2nL7B4Ge63x4T7QD6aVBcV4kSJhJJShs7dbEv3CwrSpK8hz0BjnN8SV6W6SFgdYsOg7JM2ZAtFnL/lt21bohs3apS+CNqnWxy3hVYeCSa3PiTY63Cmk8SbWodlHC5ideqlNvvLHHmMGSOTfaAJUYxLGUM7eN/480lvNkrF1a3p/ILcb38GWonuFwAAAAASUVORK5CYII=",
        "laugh": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAG6oOaFfO8cPfmXuOQW1zMyWWAAAACXBIWXMAAC4jAAAuIwF4pT92AAABcElEQVQoz4VTPUvDUBR9MRU0omZy0EFRXFxaRFxECTh0VAQnQRF/QBC6CEIEVyHdxMnWX6CDc0cdBAV/gII4V4smET+O933cNMFSz3DfzeG9+3kiRBdYG2czl26eG/NBiC6y3CgM6m1uKGAyfmTOLtLn0fPmNR2tkiHngY9l6cydAjvmoo/Y024hQKSv9gDbHGkEmFBOE0kpDR/iTZUdcBwdP5YtOPrgzgLU6BjXDxgreCXbQFWIwZM7Y/rxSaQPT7pVYwqIKAhAuYfxYowNuKIXiciSIsSqGMAXeX04MEbc4pwqksmtG9cY6qVGTb7n571FjXYkHfwIsTBp8KSfq0QhTz7RiWRJFlK4qiRZvN0mS6p41WYRlXVCGS3dphrIAyJZp49vMxA5OgfYv1+8AiVuYpeHHHJyM2S1jllNTvE69OLKkquki9MrtteO96YzK86IgUTF605ls0SyOewmMCkhlqL3V7Rx/T95d/4R8vgFjE8gyZAeu60AAAAASUVORK5CYII=",
        "ghost": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlX2OOd6I2Wfjs5LDrjbffUvAAAACXBIWXMAAC4jAAAuIwF4pT92AAABLUlEQVQoz2NgwAc8Mqe1oAmxTP0PBJEOyGLs8/+Dwc8CJMHD/6HABiHGBtKa0QYyIgEu2P///x4Qffr//x9wW+z/W0BYzf8/w+y6CmcCpWOhgvn//8A0nf//DcLgtUcYz/X/8wUwg+P/1wswQd74/w1gBiNMC8QoATDN/P87QrD+vwGUDmBgcAGxgAQrVIX//w1ACxYwgAnu/1+gzhAAGmHAACYYoc7TBwry///AACYY/3+CCyKpRAjCzUQWhNuOIggDw0bQbRowFbFnpiALcv3/b8bAkPz//wIkQXlgKloAlPn/ESZ4/v9GcDIEJ0dpaMjXA9lfW0EiEfFAAhJxfEBWOAuQ/9WhFMh8AEkV+///LmCo/v9/OwM7kAlNLRwze4Gk1iIgcWNmA66cAgDZMdvT79hNSQAAAABJRU5ErkJggg==",
        "skull": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAkupKC6jMK1X4un8fQmqXju3DAAAACXBIWXMAAC4jAAAuIwF4pT92AAABcUlEQVQoz62TPUsDQRCG97xLgicnET/aE9FCLO4Ee6OFKIhGwToKlkJSapVSu4gINkryDyL+gYiIYGVaKy38AzlN4ievs3u7t5vGyine2TzZnZmdnWPsX2x5bPpkZ66XLQQgi0ZMNigY0WfNnAKktXMJXKI9w7ers7R/N4F1RC/crwX4VGwA2ItXd8ClhAfoyFBOEWcSFjCpDt2gHS8yQKigDZRkyI6uriiDpvGuYQXbwq/jVMMVvAlfpj/tIQrLJY2ugPOoMR8tJsTFq4R5SopQiIJPqFmYQFaIix8BHzCuYR++BexHVx8v41hAF186UYOyirYjyqmSnABx82nBr+Y1SSzaEN+igQtSnwKwRwoV2yI+SrxXJNWkix6QZykpTf1GWbo0tcDSb8QCXFMNlDeDyIDU7v1D1gPrmBKhvE3jeAU45/4exiOk5I8KryCxK7SOyHzMGFNnqQHLGtBWMDQH1I9Zq2eS7dEtso3wjw/gF2Ni4L1fthjXAAAAAElFTkSuQmCC",
        "bot": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKo/+uMPznWPnyi7qGmtB6WwAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA+0lEQVQoz2NgoBnYKCgoaIAmxuz/////n2iCXECx/1/QBDlAgv/RzexVUsIUBAJiBNkklZRA2kHkxASooOh/JBAMEeP2Rxb8sgEsyP4fBRSABfP/ewA9KSjRCCJb/n8DC9r/P4CwlOf/ZzAt/18BIcj0/yMBQWMQyxhVkPP/BAYwARXsrQcKsvx3YAATTP+/34CEWgED//8PDGAC5OgGcPgGIARZgdwF4Jg4gBDkAXoUGFkb5wPNZAWqBhNM/39Kw2xnDBVgABOEHU+UoD00CKGBCwmllP/fleCg/r8bInkgwAJIZMYji32FRmcWUsx9WQYzPVkQDsxoldgBCdLL6KYNsswAAAAASUVORK5CYII=",
        "cpu": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1V0xJDdDaD7HNBASpcUKuAoAAAACXBIWXMAAC4jAAAuIwF4pT92AAABEUlEQVQoz2NgwAlOGDAwLI1iYGDuQYhxzf/MwOD/hYHB/ucCuCDT/48MDPN/MjDI/1eACxb//6Kk9P+/kpL/f3OYWMX8/3Dwsx0ixp7/Hwl8KwALcvxHAQ1gwcr/v902CgqKJQoKSqfs/z8dJLbI/v8GhOu4/3/WYmDgAdrigBBkAdp1AGxiAgNvoCAQiF5gYAObygwkNzC8h1jyD6j9/3+gnw39/wvwwqy+wPj/izDIGP3/AqwwwQDG/58YoIKM/78qAUE8iIUk+AmVhU2Qy/M/quD/KQsYQHYkIARB7gzALohVO/G243Y8hjexBQjWoMMayFijA2vEYY9i7IkBa7LBmsCwJ0XsiRZr8saaEdABAJW6RqYJVmJBAAAAAElFTkSuQmCC",
        "code": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAAx7eo+EhqaU6kPTGjxqMtpNYAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAjUlEQVQoz2NgGEqA6fQFEMW7RwFJUPn/TxA1/78RkkJ7mOBnBSSF/x1ANMt/hFKgwu8CIAaj//+vCQiFhRCWyP//YWgKkZUiFCKUIilEKEVWCFPKZ///hwBCkLH//+cHDFz//zci+1ji//8F2AWxasdqEXYnYXU8dm9iDRDsQYc1kLFHB9aIwx7Fgx8AAH79cSm2C0MFAAAAAElFTkSuQmCC",
        "code-xml": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHwSl4JEYx97zeGJHsy940dDJAAAACXBIWXMAAC4jAAAuIwF4pT92AAABC0lEQVQoz7WSvY0CMRCF3yLxI/5ESAYSERIRDQAdEJFCcvFdBysqQKIB6IDr4BANQAfQAUJwx/Jz92682Lsr7JQJPLtP39jj5wFeG+WVQ/z6dYgTVuxqXuqWmKejPMubLdb4k/x9G6h1wQ/9pcKbnFXyOYcfmAaqvMiaoXQ049iA/JZUoPBDarRKtiWVeAUaZE+DR9V0k39AqsNTJQaxZhcGzWgQHfYRosEIaQ2mZlzigfYjsajtCEVTnuYRUbk5KMc7ooNMS3tOEbek0QU3MWiu6fMTiWuGhnik7B8bElqX58O+yDplbVbZgYTJKt55cAyCvIUVW3mL5xA7dpboMXDM0dYxCGjtXjzn//gxjG9Ui+isAAAAAElFTkSuQmCC",
        "terminal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVqn8A9xFHAsfmHD4xSF1S9YuAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAe0lEQVQoz2NgGGDAttoBU/DNfxVMwfz/nzCVtv7HopQ9HpvSUvop5cSqdOr//xswBLn//1+AISj8/3MCuhij/X9DbAoFBkjhGywKgXGEqZCh9Q9YIZsgGIg1gAU58sDU+v8QEIGs4TxU8Buy4H2o4DlkwSolCEgY6GQMACcTUX2USVcZAAAAAElFTkSuQmCC",
        "bug": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHqcJwVXlktg99nBhhEsgKQmXAAAACXBIWXMAAC4jAAAuIwF4pT92AAABh0lEQVQoz52Sv04CQRDGRw//IEho/BONibnYUUhHYYzEFzgtrgYbWzQUlmipDZR2ameH4gv4AkaNrYm8gREPOInmc2Z3D1aMjVPs7fwuu/vNfEP0dzRqssYzNkugLZ8Criw4CtydXD4DyxaMw0TNPl/QrB3lIwdpoqSGtyalGPJE08DTOvBgUprCO9EkvohecEi0gXOG43iTP5++fy/5GYpKTle2Kj6IKkoWv9HMRZLKKfUaOSV0vQgGFYRZ0aSO9jZdd6VurtDnEeqGVLVWiVPgQu8WgGNTk1MV1XP7UoO+UaIELs0LuEZ0+u0AfiwcM75vQ9/f5heVjgFkdTVp+hDkOhO/IRvVcF0gq6EDuG7GkiTQluRhS8MxBH1YEQsExqS3OnJ1sVFgAb2ysZN700kL5NYiTCs4KzKOBM7Lbsc8E3roPQJLdQRVtMzIlGORHfmcHp0JluGsatbK8rk9kjlgV5IlYR224lUmQk8IrbGhwQ0NJqSoPFm8Vk7oNLXbtIdyKP1PfAPuAC8ZOUsKZgAAAABJRU5ErkJggg==",
        "wrench": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/Fc3sPLin0qEy3AKaB9kT6GoAAAACXBIWXMAAC4jAAAuIwF4pT92AAABQElEQVQoz42Sv0oDQRCHh5zRBBKLE2xz11kIXp5AC0ErrzCVCOsDiLEVi5xPEEllYSGIrZpKrLS1s06TIrWEVXOiV/ycDbns7eZAp9ji42Nm5w/RH+E8bF3Y7KUJ4NZkJcXwacKuYogNVgVGpyF+DFiHvCzUsGTAO+ySD+kZZYCIRZecm50pnMOXyuCxrdMW8UEhi2wjSuE6DkjgnkXgPIVtbHCtIyXiOIVrDPuIu5Chhm1c0YJqyX3ScIh9oha4foszT2Ie76RUtyIQpNDHN7+9RlDWM9FdnyHR4qTrksChFrnrzjM5IWSUFX3sbfL0k6w4bob/9GqK47i2xGXeyDaZovQGKwFZopvdxFTMsFyxniNWmjliIUekMs/MFnmwyYzIhzV6tEVaFGoKnnXAfbVC+6qrAnEwc/9vJ6v0j/gFSD3BcsD/2ewAAAAASUVORK5CYII=",
        "hammer": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+1Zb4oqoBe1pHxA5e9N7aSyrAAAACXBIWXMAAC4jAAAuIwF4pT92AAABKUlEQVQoz62TsU4CQRCGJyhcBGygkVicJCQkVFhb0EtxNlQU2hkrKZSe8ABHQw2x0mewOR+A16AwoVg5ydHwM7vEvd09CwunmL3775vJzH93RP8RuQBIlle2eAwZov+LiDiyyv2DWrHQOuL3RQBxYYpHwA09u+gtzokuIayuT1ir1l1TPMVGtV6bYhk79ejbFEtI5GiKTycFOBeRzK1BMeAjxLW90j2fHcQPJogNowU+Jyl4xrergfcI3GlQtNhSfHI9Ig1W6FV69+LrSevSHtkWI4iJBqsy1bghX2mwrdIQ2tEfsEqejy8XJArYagckaoyzoLm1BnV8HGa03qMX8DJqI8vcLEh53tUFWdxmQDpBMnVBKoaACxLNDGfS+hC7KPNpv/Waf/kD9hNit9qFsM+zAAAAAElFTkSuQmCC",
        "settings": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAEHRSTlP/APBqK1ca0Q2CSsKL3JyzzfOzLAAAAAlwSFlzAAAuIwAALiMBeKU/dgAAATlJREFUKM91kz1Ow0AQhZ8M4VcgPUgcE1IYgYRowk+FqAgKfSJRUrAlHaGhQsLiAkBBjcUFwg2goOcCkRBH4ATMbEA4m8k0fvqs9bx5OwaNwp+IT9/dCNwD1kO4DKndAB4qnAzgHbYeMBvAC+QVTBdg0mIZyBKgyVY2gPEntr8wT/bQ+Mai8/BIe2COfPJiQ2Hy4fUbWfdiIRMoDq9/jcsAV+oWXBUnxwf6fSbPJ+LtRWAVUwrOLzcf9XmGrocl0ZUUiDoi2h7WEeWqpeRtLZWWYKwzx6nCyGkGTn22xfgKsH8L3MsAJW9ePDWrmCB30C37/HT2HvIlzJA3WKvpuGOhHHcjx61GpiXTvDmmGUgQ3auPThz1/0PuD0I2r8O8OPuKyeIyDK9NZ3htxi6YuYrm0prrbf8IxfoBG6tcGLI3jHoAAAAASUVORK5CYII=",
        "cog": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAFeORTfTVOgdhpyzFoHgmKF+0AAAACXBIWXMAAC4jAAAuIwF4pT92AAABKklEQVQoz31Tu07DQBAcJ4gIUCRL0FBBgWgdJKh5fUAKGhAFET+QlHRIvFrgS0zDdwT+gg5xxEhBkYbduzM20Yat1nM7t3Oza+DfWN4ywOFkClgdACTQeqywJBshIVN0XfoLztEdZqTbzrhXVZ4xRlFVYrcEPytsSbjF+abUu6cIraTPUvMG3OTkabIfWh9JIXuStvp0O17Agt6Vc6wFTc0f9FjvbzMo1I4DTQ6EK6I6ms+TG1G6HL5zfBFoQX6T38CV8F7lIw8MNDgK7fTaLtc9uMZjoK19X4BbfqjModd4z6IfnzpJvTRhXLLXKA3o2KBJNxvVJH3VJJni4zNP/jyzbshdNMRbtzhlXd3k69Jkcxzm4OwRz1gGc23sBbNW0Vxae71n/gi1+AGQByStKVCyuQAAAABJRU5ErkJggg==",
        "key": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA4B2rxI7xCWVUPS2dfNL+3FOpAAAACXBIWXMAAC4jAAAuIwF4pT92AAABDElEQVQoz52SsU4CQRCG10tIRBpiY3nS2XEdJVa08gAm2llCAr029HSUUNBrZWtib7T0EezM5U4ChPA568Gyt3uRhCl2J1/+m9l/5pTaExfXbyOXTYHZa5710DF7sFnw/Qf5sWEf0s9BCB8WvCF9Uuq4w9L6Ghr6fibdwRJxV98nMDHwiEWWNGkbWOcuS8ZcGvi4zetUDRwTZck9t/8rC2sWdi98Z9DhzHOk3ln73sOCKdXAm6cIY2/yIozcHYkw8bb5wta6sh+ZeH+BVIzPXaG8jlNfGG6sm6hI615+35vWTWuMWcVUH5FTkaEcQ7f1PGRlC0twpScR5WFSFpZ3FLTaskHfuqq0vtRh8QtmtLPZ1aDG7AAAAABJRU5ErkJggg==",
        "key-round": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMApuACk/QdSjJbbBDNsXuZQA2ZAAAACXBIWXMAAC4jAAAuIwF4pT92AAABY0lEQVQoz4WSvS8EQRjG56zc3jnExTUksg0d7koRxYlCuZEofCT2IhGNYmvNXoOOKygUEo3Q2UaoaURDoz7xH9xmz1ecx+zM7nxswVtsZn77zPs+875DyN9h7I+ULlKs8AoaDxUNHoHFvcq6OUO7oUAbWDjffgY+JesB1nya2Ea7LuAGArYxHdwJaGGJLzx8JSzrICpw7dOC3wnMI6AG884yKThIkmbwQ79Xo2M+aeI0hr34iPLZdp1cohrDLrwlSg8DGoxyUvikHSc31L883ifdWXiJV+toJR0UlrJloexnjrkQgzHcYY65sBX/zpWxmhYaZ0BDFU4P727SOYWq0LD4POYU4dQJZyuKMPvI2WJNEc5QMHE7PuSrGQ+ATk3OsclKe5h0JTMjobFniy7yu3YqZItmrCowQ5+EEZV2UzAHcREJTQQlV4fh8aFosfYEQx2aDL6nnrWNlB8mnS0W58n/8QvYt9Vvj3XBtQAAAABJRU5ErkJggg==",
        "lock": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVauCCc31GWu/R99enDY3EpYnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAyklEQVQoz2NgwAccbS+LoIvV5v///+06qhgjUAwoKoAi2P8fDH4gi3H9///b5vD+//8XIAl6///WwMDAkf9/C4ruXyBqPYr++P8GIIr5/1eEGPv//wXINBjwwVTE/3+AcOX/TxCG/n8BWgou1vz/WwkM9v+fZAURq/yPAqaDxFjiUQW/OoD9hgZAPub8/0nwcKMgGEjYCOr/nwAUZPv/BTlo/f8nAEn+/x+QBSHc4SeI1e+gUEICkFDCGp5YQx5rHAFjUwkJWOHKKQAsHuSTjGdJPQAAAABJRU5ErkJggg==",
        "unlock": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlWCChn02VnHa0a8nDVlvDObAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAyUlEQVQoz2NgwAecbIVb0MVi8////3YVVYwDKAYUVUARXP8fDH4hi3H////dorn+//8NSILu/78tYGDgyv9fgqL7N4jaj6J//n8DEMX8/ydCjPX//wBkGgz4YCrOIwky/f8IYTzPYsAURAaUCW6W/P9dEAasIWIx/1HAUZAYSz2q4HcHsN/QAMjHnP8/NjUvUoICDfn/E4CCbP+/INvq/z8BSPL//4AsCOEOP0GsfgeFkpISWihhDU/0kP/pgCuOgLEpiASsceUUANPI3eppFulaAAAAAElFTkSuQmCC",
        "eye": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAUfUVvnOF0FzjoI84JQU3rIJlAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA8klEQVQoz2NgGAyAWXTX6kADVLFr8/8Dwc9cZLEj/6HAByFm9R8OFsPEeIB6P3lHtG7RB5pwACrY9P//lz4Q44X///8aEDHG//+/Q+V56v//bwCz5P//z2NgMCtST2ZgePb/vyLYhfNBNCPQvE8CDAxC/3+CXMvy/78AWPn//x/BZjmAdX8FKtcHCX4CKooHSTHUg6TY/n8KNtX/nwDS+B2s/gIDAztIefz/AgYGXpBp3P9/AZUz/f/MwGD/XwHIXP9/A3ZBrNqxWoTdSSxg76I5Hqs3gTRmgICDTgA96LAGMvbowBpx2KMYe2LAnmwGCAAAd1HaXG11yEoAAAAASUVORK5CYII=",
        "eye-off": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FNdcNORorxAgSbvFQvu0zAvAAAACXBIWXMAAC4jAAAuIwF4pT92AAABXUlEQVQoz32TvUsDQRDFh/Mr8UyT2FhtbC38AHsPU1iKvRArFWwUJI1gUglWnp1l0NLCVP4H1kkhCpYKFnZrcigiPGf3bnKne7jNDI+3c7+ZnSPKPWuhq42i7IoT0FVHLKo86yz0oiN6ChUO99uN1c5fax1AdP3bWoI9pxkrtugsVo9FnAT69FJb3lVcIUydMcAz2xO+ETZYAIauC9859IHkbwozJpa6KDPAtJT67nEomOa5bCB8LQ4L+OK6UpVu8E6mlZalSqoWELEfmlseGwL4ClUaxwenU9BibXJ7IvZVYjWiXB/wsAK5Lh/SNYWBfIhWTM4dIAZYt0gWnmkRA9iL5HfNZDyxNm2bZiBtoqfNuysD8HAko0tGyxNoy+SXgM95k7yaJ5B94Hr6JH6OdAcekZ7K8D0vRNrIrsut2QVEe57KWMmf22lcdv7fLHcJwzzrfp41cMXiYf4P8wPFdeWtIuhH0wAAAABJRU5ErkJggg==",
        "bell": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlTowxdl1TPzQQuNf53u9uoEAAAACXBIWXMAAC4jAAAuIwF4pT92AAABLklEQVQoz52RvUoDQRSFJ5rEIZtCn8Bgp03SiIVFbGxsVogE7NJY+gM+wOYZAlZBEiS9ASu7vIFWgo12dkE0iyGiHnfm7p2Z3YUUOc0cPubee2auEPPUfBmfpNkAkQ6S7Aha+y6TdYKTtgMbQPh06gPblnkBwuiO9DG1sAiM1FkGWgbe4YPMOnYNrOKKzDE+DXynalX/Z2CAPpmSM6mOQzIFTAwEss7DjG0PQ5EpMo2EtO0D8OuXOLtKXxGc7ofhAycWK/YdVVzE7hZdhvf4jp2PVYY5hNzSjIyC4FGbcztcjf+iT3CX0KCyHGbOumRPD1jGdM1RgFoE80hpj7aWlN7dc5Jd03febDjaGooFJC9bxZ12Cubx+6rDJGGc0FVJwX666SbQyUzyzt7mJ/wHiV+9CzBeHOwAAAAASUVORK5CYII=",
        "bell-ring": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1RD64XGM/gYnmTaC3A9aIoCAAAACXBIWXMAAC4jAAAuIwF4pT92AAABf0lEQVQoz52SMUvDUBSFb602mJqio1NF3RscBCfFTVB0LDpU8Acko39AxEEjWERw6eIkaBcHXergKung4ODQ2U2rJbSF43335dmmioNneO/x5d1zT25C9LvSV2o937y4VfurK3AXDaJ5sHaIctgX6KFCpxBNko2WYlnAtUINu34aqDIcwxuVgdbWjQesUB73DBdx4Hho+UQWb3SGJsM8KjlgQzmNAA2bC4nW4T/JQS6sWfjgGl4K7CUq411d4mBtutbVqr7Nt6u8f1IIN3457lTiGzY6XHGs4Sh71fhdbLYBzBz4VGCYDh4dRAYGqL9E7HVSV0Wx2MhZkJOFroEh59EaMtlV+qn4ZHOqWCWTmOfUNLAgMyKZ06GBz9/PPYwbmNKDl4GZlhwkNq31mqv2HT0EMzg9PClLIfJ70AqkwTC6E30KscQwgwFt6++elPruVEyyPfF25qb7NFOnf8h6qGZX/QGYwVFRwiRhnDDxjwdA5A6azgLLPzo5d5d/J/wCCofyQo8E3kAAAAAASUVORK5CYII=",
        "megaphone": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVK4NJIfk79f6mMV4ZjfKm8geAAAACXBIWXMAAC4jAAAuIwF4pT92AAABKklEQVQoz8XSTUsCQRgH8Gdfem9TkOhoBEUnnVN4qg+ghJeITtGtQ2Dduu2taxEdRYUSuqkEXf0IitFV/AgFtqtp/Jtx9kVmD16C5jDM/HZhnnnmT/Snw3pNRcxswu0pZpwA2FT+O+aGy2naX7/llMbH5PtzGcE4i0ncCAkXTKJpBzRsMJK47NP1doJvJS7ih3R8+sdJXOJzBGP/ivPoR1GHu3uDwflWtcsC1MJ23L/5SLVQh08+WvZU7x49JLOAoxau3nc4ukkPqYn4Aq+BcuI9cCexhryOsThUaF1iEnULjiholT9XW+IB+oaNvFhmUfRusYIvOsXDZH3IPNTgsj18K2kpoKJhoGSohZIBR8EMnA5GCq6JosdqLkVTXlScA0YsEuFctTcj+L+oi/xYGTpMUQAAAABJRU5ErkJggg==",
        "mic": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMADfUh1K1RnXtjg8DnbDcbqLpVAAAACXBIWXMAAC4jAAAuIwF4pT92AAABKUlEQVQoz73TP0vDQBzG8V9Mra2KBhEFQVRQcDKdRWl1cqv4BlJfgbq5tYMgOHVX8N/ipqtTBScnEV9AxVegMfVfla9JvMQkSkEEn+GGzx0H99ydSKv0bK7fJE23oJFL4AxuzhNY9NCJWxZOt6Eawy4aIhYnMezmQSTPWQx7uVPDv6O+/IUDwflvHSNArTilsEwpwDRPCq0oNn6NZapt3IuMMJoN9zymkuJdpE4hw6vCOoud2FfDJnvt3qSfPGOa6V2HbfR5vfpJ8SwrHj66OxUUZrBzaXepXdJNKgq1S+ZkaH58X/p5M4JGdnH8HvQiL2FNHTDprtAOYDVErQYTW0dL0Ix0PIjKWrT5nU+7iF2HtuHZgpF4YbNw/f3VgvwFa80fcPqw5UeRD1PUyIrQch7WAAAAAElFTkSuQmCC",
        "mic-vocal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMACWrpHZT1VNmnPbuDyi5vfib9AAAACXBIWXMAAC4jAAAuIwF4pT92AAABaUlEQVQoz4WTvS4EURTH78puJCtkIhKWwhRWoSEbiUQzk2h0RqURRCQ6i0IiJHgBs4rVLvECGy+ARENDQb1TeQBidmStv3PvzN6PafY29+aX8/k/5zLW5WSL1ec0yzcAlCyDZdbBz5sBxwTDV6BDMrzdvwTO9IjAOeWq4VuD/YhcunIIXQWX8CfS+bAVnEbduJM8duJxquBdAsexoVosw0ssZyTsAyricYJXCV+ArSSMJ0svAz/80QtcdeAIQmCZHgdoSe8amg1EE0NHwE6H9QD3C7FKqqEPtK2sL9im1NfnqRc5a0k5c8Auyzuk8LtMTQWTiJPAvD5Fh+QukKtr6BsGA35cpyblJ3eeM+boo0LObdeADtbSzlwYanw7tS8kG6KApS2Bi/RmUcASY8NPq9cGnLLYIHUZPjJNTE8worbW+u+xE4vZZGoWYgdXig61pk8N4QOjGLMq6A3ZiRyj2nJnDqt73X4J+wcMrtTayMc25gAAAABJRU5ErkJggg==",
        "headphones": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAUfvt0KlqHECaLq8MhLeeerH5AAAACXBIWXMAAC4jAAAuIwF4pT92AAABRUlEQVQoz63Tv0vDQBQH8FRr4o9ira5CK4KDIKdOokO7dmqX4qi4OZnFuQFnsUNxVXB0UHBzsf4FgpOb/gnptdZWka/v7l2Sy2zfcPfygeTevbs4zljiub29Wl1O260AhXy07RQccj+x6bJB9BZiPAL6b753XgPWInPJAv0G6aHBRUiTugIrnHll7EQvnaHn62QKMoiXFKjr5A6DpJATrOv5CZUEs/hRU04gsEqG7NCUQd/eXA2q/hn82viOlv7K0MYLvcIkvmxsYpPGCYQ2vqBEYz6N/JjHZ+Oyw5I7bhwYpNhiXFJ5jPJa2axIIe80iwS7hVcuq4mNQtFg6Myjq7CIj3j1kFpqsD4eVHufi/CesKSLGzg3+ObT2qVDqugmq1D9oi6qaPGxw1wMV18nP+rCiBtyFffGa4s9c9kyD7Lq//sH+APWkdtkR2NLwAAAAABJRU5ErkJggg==",
        "headset": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVqrkL5XxBb1uhdMRShq1lmygAAAACXBIWXMAAC4jAAAuIwF4pT92AAABX0lEQVQoz62TO0vDUBiG4zVqa0sGFUWIRHRwqUjdtAkUwc3r5hBxFlIHXXVwb/sDRH+AUP9BnToLTk4O4mxbbawt+nouX5ITRCffIec9D5zzXc4XTftD+sP23EUhzo7mwXQwobKeKoS6dxFLFkFq34Ywz7bL5ckdtmQD1u8Bu9ysAb5D8Ak4l24dyFE2VbQoGd1FV9ph4Cq4aQQoCVNDM0okg0OxVrASwRo6YrXpBN31KhKCr9Sse3DE3U214oyIOoSGCk2csW8f2tYWlZwcs4pYZGaQN2JVwnvu95lJi/Y4MiZXPYQ3HCYU2DAq+OLwBR3DJFhnGXxy+Mgip0PYK9MyMfNf8F2FpwIm8FHI443DDWT1SwEHENSmnYTJpzzuSvRaBLVxZlqyIW54KLWHJZqh0VnYsg1xFbH5gx1TF4OJMpim7PiLuTSNORV6NLdOPAKXfx0L8WwxLUz/+qt8A9mF+oGkRtAgAAAAAElFTkSuQmCC",
        "music": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHCmcQuW+rQjY9V19zWddRRGwAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA60lEQVQoz9XSvQ7BUBjG8bf1lTBUIiaLwc4skiZmCeICmEXcgIFBYnQJNVkZmWt1DTZWEVKVyKM95fRtiVg908lv+LfpKdEPG5urMCmHBexR0GoGnJU45coQa/ikboVcdBylZdrCennNR1VYy3kyw4RD9417YpjEbZCmEGq4yhPD419hofqOa8AI40R8vhDqHzAKzLsSn/kI7LTyar7yMZyJ6h7KfNL9qFMPZT6GE1ERM+L5OCyiITrE8ymgvweWFMjv3M7du0iZz7rYJArklSFgiZtmeVLNSl68Osuz+Xk2P8//aZnnk/mvewA2Aety6YrQYwAAAABJRU5ErkJggg==",
        "music-2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqpxVYCPS9gXiQoMPkDYHDxzKAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAvklEQVQoz2NgwA9aVBowBeX/p2KIsf7//90BXZD5////nw5gEcQwgPn/z3oMA5j/fwzDMAAoyKP//38OuiADS/3/vxiCDGHYBHnUMbUzYDp+8AtyrFba1Ywu6AkM37logo3/weAjWjxiCrL8/1/koo4m2Pn/WwADaz6q4Pr/pUAy/P83ZMH9/xWAJCOqoP5/UMQy/f+JKciNTTsTapzBLPqFzUkzsDneAYs3PzFgCRAJBsygm4Ie6qBAbiCQTwBMb5FDVRxnuwAAAABJRU5ErkJggg==",
        "radio": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA0g4fa/mY8bajSTsHe1eplDErAAAACXBIWXMAAC4jAAAuIwF4pT92AAABDElEQVQoz8VSMU7DQBBcX6yIQBJZfOBMARKicUPvH7igoEFyxAeoqJ06DRYvoKQDUUdKehp+QH4QWYoxAsEwZxMsRUudbXY0c7s3t3si246jSYvvL5tsbBWuOZMVDd4BojXZAcY1SPDelt9gVYsZ9mXeUH05QOXKukz++Z3jdq9jHhkRnbLgAYEjPXyw2RnRKwLKv2QVefgisoi7KB/l5En2Uox8FM5EGboOx2l562pNSoNDGkoQGAsUoUfVYiEDvNFc3AMj93niCi905MToEIXFRYcNE3rq4VsyhDMEHj4NKlki10m1XL1oWIsbllTzf898nrbP1Aeijk4dsroOdXGbK87//wzqt9li/AA2688YefaqgQAAAABJRU5ErkJggg==",
        "tv": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlWjBBzb+0eEbuVgLLUQkSsRAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA1klEQVQoz2NgwAmaF0BoLguEGGv9ZwcQzWL/PQAuyPH/vwmIdv7/vwEuyJL/H6SUxf7/NweE/rD//0XACrciWcSa//+jA1Dh7wBk60FK0RSClX4GmohQyNqkpKS0+j8Q7AIyNMASvPn/UcC3C0DB9v9ooAKoeT+6INAJPP+/PxQEgWd5YEqu/v8BBs7/P1EDZ/7/CQyM/z+hCur/FxgVpIcg8/8/qILn/xswcP3/dkgJCejk/1/AwFuPHsXfL4BiDw2AYtcTTen3KSCTbxkKIgHhtTgyCwChEuPmgO4zsQAAAABJRU5ErkJggg==",
        "monitor": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXHGdu3SH2Q9w4xV11gsvS/AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAmklEQVQoz2NgoBQ0r/+PBH5ZgMRc/6OBEKBgPrrgNwYG9v8YoICB4//HDcg2cMv/b2Bg/P8X1d77/wWAgp9QBfVHBSkR5Pz/A1Ww//8EBr7//xMFQSA1DEyJ/f//gIE7Hj3evgLjrApdcDnQDB57VLHPB0AmsxQpgcD//2BK3QHZ1v//saQzDEEWqLmfkfVywmyZQEgQq3ayAQB7HePpL6JZjwAAAABJRU5ErkJggg==",
        "laptop": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVarweQ8zX+UbSZG00MZf6ZlVAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAoUlEQVQoz2NgGGjAWq0EB9sDoIIr/iOBLogY238UkAAW5EUVvAAWnP//iyAc+P//CRZc//8AwlKe/7/AtPx/BYQg0/+PI0vwISKU5KCC9ajh+R0seB5V8A842uxRBT+Doo7l/38lJPD/vwNQMPj/F+T49v9vCrbHFFkwGGzT/v9NyNo1/v8Gq0cDINMmowtaghJIP6rYD3ASYRNEAQm0ScUASYXXbdqPeWIAAAAASUVORK5CYII=",
        "smartphone": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVasJfUvlw/TSu6cc6B4750+DAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAZ0lEQVQoz2NgwAlYvZXAYEsAQoxv/X8o+HUALmj5Hw4mwwX9EYJf4IL1/xUFwUDo/3e4YP9/AwiD+f8PuOD//5isUcGhIhiWikUw/y+xgli1o1uENdlgTWBYkyLWRMuDLXljzQjoAABCTMCDEmQcCAAAAABJRU5ErkJggg==",
        "tablet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVapK5vwU0LcyfJFeXCXrR8ihAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAcUlEQVQoz2NgwAHYTivBwZ4EqKDJfyTgDBHjjEcW/DoBLMj+HwUUgAXz/0cJwsHS/9/Agvb/GxCWcvz/DKbl/ysgBJn+fxwVHFqCJs5YBP2/ECuIVTuqRViTDdYEhjUpYk20WJM3A9ttREbYm4AruwAALBe/2skSrycAAAAASUVORK5CYII=",
        "gamepad-2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAU6sc6KM6eMKS94baZFxAaTBNAAAACXBIWXMAAC4jAAAuIwF4pT92AAABYUlEQVQoz8VSPUsDQRR8yZpLJCgRGwsFEcXSbQMBLQTLC5Za5DpLLdTCRmsLE7CWFCKWSWMdJD/gtLTS0k7Ui17O0/G93cvXL8hw3A6zb2/mvVuisWNveynBynFPm8cQ7q02iRE0jdgaFX9Ec4Cbx5kECzuAx2IOgTfwdFyc8bKOr+Ek+/jk9xtvqfNaT8zhz/g0OUBS7Xh541TBA6XxbsV6dwodXqvwissIV43YiByEvPrQVcl3IGI1VIhlE/wwypTaLBQvCRGRQkB11iKPJrDBRS40NxSTM4fuLCWizy2l5MPWnY8b4wKZCFlc91uSiFkT9mjQfotz5PEtVMmMtLBT0+Evs2lXUgUvTJ9Ro4wZQMUOuGMGVOZKPp7pjb0sx2vsHmguDORfulyqXHZXDWy9Am3xKAEXh4i0lDNiY6x84ZImLaRtM5aELwo7AT60FdUacGvZ026/H+fuSo/7Ev8Dg2npUD6TBuwAAAAASUVORK5CYII=",
        "gamepad": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1UJHPDFkUp91D27oWlp1HEFAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAnElEQVQoz2NgGCqAeVr8fyTwNdMAKOj1Hw0sAQqeRxf8w8DA8R8DNDBw/v9ogGKF/P8JDIz/P6FarP9fACroYYApyP1/MaYg7/8fEBH3EoQg3OD8b3DBVqA7vjmABOO/wgXB/ixgYNjNUP8dXZD9fwH3BnTtrP8DkG2HWMT2PwHTSSzlDgQdj9Wb6AGCNeiwBjLW6MAecVijeGgAALZN5e1UcEojAAAAAElFTkSuQmCC",
        "joystick": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAE/JrUvuF1Z0f9dA78CPwzYuWAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAzElEQVQoz2NgoA4Q27U6EV2MRf///78OaIL+/4HgC6oYoz5I8K8AiiDb/1+Gwuv/J6AIcv//zMBg/38DiiDT/48MDPL/FQgLYtUOtigezSLG+1icBHF8CLo372PxJoPY//+JmMH0/z8DYUGeA1gE879hEVz/C4sgmI8qyNn+HwG+VkwACzr9RwEqYIX6qIK/HgAFOf6jgQagIDsoKBHA/n8BkGT9/wFZkP9/AJhEE/yASxCrdqwWYXUS531Usb8TsHjzCjRA4jEDhBIAAJSS2DtO8g6wAAAAAElFTkSuQmCC",
        "dice-5": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+03Xnx/ycgtB5iKcZKPI0u7SAAAACXBIWXMAAC4jAAAuIwF4pT92AAAArUlEQVQoz2NgoBSwOsv/h4OPJgFgQbX/KCAJrDAfVfDbBqAgy380cAAoyPz/L7IN9/8bAEnG/x+QBfn/C4BJNMEPeAVLJoAEON2RBdn/S4MEA/8XIAmy/P8EEtT//wBJkFPeAiTY/HECspmbGkCCHNqEbcclqLUIi+D6X8QKYtVOpO3YHI/Vm1gDBGvQYQ1k4pyENYqxJgYebMkGI4EF4EqKDKyHkROtTQDFuQAAG1v5E2Sm9yYAAAAASUVORK5CYII=",
        "dice-1": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/APmH/JRnNVk1J5M9COq3lMVAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAdElEQVQoz2NgoBSw7JD/Dwcfux3Agqn/UUAYWGE8quDfB0BB7v9ooAAoyPH/pwLCAqb5/xcAKcb/n5Ct1f8vACT5/39AFoRwh5rgYTMsgvafiRXEqn1IBgjWKMaaGNixJRv0BPbVAVdSZGCpQk60yx0ozgUAkQvh/9CFcI8AAAAASUVORK5CYII=",
        "puzzle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMApB0Fg+Dq+SxDcM5jl8CMLckeAAAACXBIWXMAAC4jAAAuIwF4pT92AAABsUlEQVQoz31TMUhCURS9qYOGQuoafB2M2gwsqCAEh2gIwbYWoZaG4C8NTflpqKFFqq0hI5odWmr6tbRFDk3R1tAoH/RLGZ7ufe8/s6U3vP/++ffec8599xP9t0JPbxl+nL2cjoArwC7RMdB3htgseKWjNu97BgtbAnpLsvfzv4Eb10Ab3gNQD8BndDOhKodNkIViANqoEOWAXoa/t4KSQIlVVdGhP5E+K1lM1ik7WhOb6hCpoW8kjdvw1OEC2FYFH/17KggHSUXtiDV+EblwNPhuzPh5auv6TXhiaEysFWM1qPQ50U9URreM/kdAqrWGaqjMS/Cn1pETxji7Vh1rkAltUEKoszXcMTBzoKhaGqTpE97O0UtpUNJ1YoRr+I5KFyIyDoEtRSSSdKiLfRcdJUnEryta9BypoMSzTaGiGAYUZm3KJi3rrkXFU5PvWb24GmTGEsXtHRV4aBxa8Bum6S56+qamgO8AiwEpiiWvuA7fHhkfntFaAAIwwTnMoYdhNFKar8ZmpOakhYEesLQZQles3ehRNENIR6pjemiHM8yOcGvGe7gW1lbF5eVr5t8/5QcTEB73DqLaWAAAAABJRU5ErkJggg==",
        "rocket": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+Uic2WsYh1olC8Wu6Dj2gRRSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABhElEQVQoz52SPUsDQRCGlxhz+ZCABkIK8RS0SaOdIMjZiVW0sLBKVLBKIWgrUbHSwkR/gBH8AUJ+QGxSp7K+dBYWchrxIzlfZ2f37nKpxG1u97lh5p13Rog/nNjcQWuYPRUArIfZGeR5CLFZZlgYZGUCTqOJ/QGWtoHJc2GFcp4AmZIQTUwHLGKiVxUiaaIUwBlwsgi6Guxsnu7ZyMnrGN4U2zWpLHAs79v4YZawWd47Pyys8PdOab7nAFMrqqC7uAxU5T2l6yRtaqyGDx3wyd9RuHUvVdyzI0VBMVP1cQlXSb/lMpzKAKaUynmGMmWsCUc3/sLQIekbwITu0TCZ5qTHbkeEfHMO6U82NIm4Cv8KyFWeLYaLV589w1mSsjPX2hRlObp1AZSMANbUWAExEsA2+gV8Sxj1cyZoT+QLSFq+JAM9GoyER8FyRMnBIglkV7zp3iB7IWch4ZpXp4hxsqMjSNhj3YOWDCFzKk7LZ7Q7QJ+Gls4PWNEGVqvDG11ubIl/n1+nsv3tdDfdJgAAAABJRU5ErkJggg==",
        "plane": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA8yJYA2a5x0viOHqqF5SkbWGSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABfElEQVQoz62RsS9DURTGb6slxUOaSizyKpGqqf0LPImIQSJlw9DGanixWvAHCBKDwdChWwcmk4QVEZ3MBma9Xrx6ND7n3Nv3XlubOMO7N7/33XvO910h/lqxbOUX67fh7Xax6A6A4y64RwyfnayH0BE+OqEF3Cbwxlvj8mXSF76LM6R4Pw3IzX0tzAsb1wy5I3C6Ngc4Ig6UeTS0ymShhQYLB9C4MDV2+NokQzpwH51Rd7AQypBhQuZFrHqjhU5gw63Rmk3r/oHhUX9QxzeySH02eJMLhFRTND7ffxAKKdll4FApU+05mgomOmKjWQu0DFIgYU3A1eaaPllik0mxekIxeH6XB3ZYyECmY0BNwyFm7jzJS5Ri6ykjDLdtcOyvONewj3Rp+kjImkVqVQaJxoYhV0yUwunjlF2O3rAIJ6KfkisD2KiLBcjHtumvqEudvd7hO4C9CtK/RmiJNRgRdB74Cr0XgSf9b1y0nW/OqtfyyiE0tp7Vsl4R/1A/zjL1kALBQeEAAAAASUVORK5CYII=",
        "car": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVatp8L9/H0MLLZne06XUFXr6AAAACXBIWXMAAC4jAAAuIwF4pT92AAABDUlEQVQoz2NgGOKASxAM2pHFOM7/h4AoJMH+/zCQgBA8Dxf8DBdj/v9fCQzi//83gAny/P8NNdsfoVT+/3coq+X/fycrCPP+/w0wZ4DMdU2HsAoQmqBuYPv/D+ELFZDgNwYGPiSHMDAs1vkP0sn0/yOKnxefBzoMXZDB/v8DTEH5/wpgwWkht8EuYN/rmgkTZL///78jSFDk//+/BVBBVqCNX4BK2f2BjACQIN//r/Eg1x1SUgI5B8R7AHQ8EETaQ8NuKsRLXCBqw3yI4E9uELkAbPr/w/oQwU82/yF2cjaC9T4UFJQDmyAxAexckLF/gUzO+8jxlP//fziILgUHESzIrDMgjLbNCwY+GQIAQiTMVHtcoPoAAAAASUVORK5CYII=",
        "bike": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA8m4IRoUVvMylJjXdmVcf1tpjAAAACXBIWXMAAC4jAAAuIwF4pT92AAABZUlEQVQoz7WSPUjDUBSFX4yNpmml7SSCpl0dTBbFzYoI4qAZHNwMODq4CbpEUOc6uIqti2udXJ0FbR0FQXEWSupPFWqP976olBc38RHC4cu7vydC/PMx5n+BK9iIsR6gFYMpAGUVagSLKuwj6KvQAl5UtuaeDeYVNm6PxBsvAVUVTlOVHTWYmFpGD4BNeg664QDQNGrKRAngXpwqE/UCF8Iqoe12xx+hXRbJhZkfcHyz5JqyIX32cDRiJ5Tqiq42hXgkuSXT2dyiZ9KCE6xCrlVhRQ0hFI6UQwQDtMauEfqAYWP4IWBLkkBeWDY8IIGwykaV6cVmOdgG+rkWReZFWqp1ZAANr/J7XZjokJpCxg41PJFsYJ/a+CC1iHOnmcIzyTt4NDVl10uoG34aby7XLAq9htzqnLSC3NydKMilNGTH79FW+HSiVX7bMymlx7LAF+Uedb6ai8xdzl5+mWvdZvf8P//mn1+N3EkqiNSRAAAAAElFTkSuQmCC",
        "bus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqFYWLc/86IxKuWrwCkaMRdjfAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA8klEQVQoz9WQPRIBQRCFh11VVpXiBtwAgZIhERPJlEAmIZbsxhIiVxByAwcQrEM4AMrP+ql6umcXOztSgRf0dH8zXf16hPgXpccuPhrlJSxD0anIcKFCdIhZEYY7wST2GxHDgdIMdqKEC2Wy/sC0i7oGRQ6ODldo6bCGng4TnKailnDjm6jO3yB50tuxDGaEtCKjGiwg68NqXdbGlsIkeNnAY0ml2cVaiC7yDK0B4BGc0RDHGJyLDCs8cioMm45rHCfekNS3fdtzjl4AnaaEnsnxyD9PyvpwL+GQbLQj7ZeptKcMeu2gWHpvpph/K7zmj/QEXpU4nutk0I0AAAAASUVORK5CYII=",
        "train-front": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVavlbS/1F0WBzQiekbxlA7ZYAAAACXBIWXMAAC4jAAAuIwF4pT92AAABeElEQVQoz32Su0oDURCGT0xC1qxCBAlYJWilNsEUFl42FqYSkkrsoqD15gUkKdTWSy0k+AIRBWtBGysFCx/ABwhhzWqC5HfOdTcJ+Dc7+3HOmZl/hrH/dHL9sj2C4k8grZeHmAMhL0zPoHQQsBi/ejnHnygYWAJ6/NsAvjSzXKDDgwzg1xW8h6+hizUFGxho2JbvMJZwcaXhIvyqyu3dabjsICXgBHrTMmsJbw1kBXxAN4YBj9ooVLAvYA25OPitCFCO4lvACpp05pDZRTqfRJfJ57NsF9j8BI4oQcfAiPQjNQRZWnk0BBPvwEZ1BDK2dyqLDuCOMMd6DsOYbrMQglO6+EcNqXgLyDEWBeq6+Bp1lpGwI364kmRsJE+ZrHyKDG8qP81g+LjkPG2H3FAqwruV0TmwsjVDml0AfkK7YGS2IR2wYG8SjmZe1UCq/WaetAQ1S7kifZHTbmHVwFfVG3X8a6CLCxlMwjew1VcV262+gccf49GY/gBtKwWOYNZ/7gAAAABJRU5ErkJggg==",
        "ship": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMArFdG8Ri/4DSNbp/RCXy5wtLHAAAACXBIWXMAAC4jAAAuIwF4pT92AAABW0lEQVQoz2NgwAsip2IRzP+GRfD/fzSBYCUlpf//gYQpQqznPxycgIkx/0cCBlDBcGTBWqig/v9vgoKC4oVAIv//J6jg/P8PYCbx/f8JZcn/V4AJMv3/SJ4g65pTAeiCHFv+///YgCrInA9y4zcDZEGl8xCXf1+EJOgP888XuCBYa9L//4ZgIyBiZiD2DlB4doNYySAxTpCuqZBAjgSZMwEoyAIUWwsL+VtAUQcgzQ90CSKOgG5zAKv8ihyb8f8LgCTP/x/I0WX//wCQZISHKxis/78BHK6/kQXl/y8AR9t3JDFe//8NEMoAIcgEVbL/fwIDb7MFLGYhkdT//zMrMDSrLgDZbf8hrl5t9v+PCsjTRxkYboJooFKu/79hwaZ6AxxeQOu5ISKFKdBgrvkPdCgkIf1iYJUHizUwtIMcYw7SCXQbHyjYRIFOBCVH3mX17nvBIXLEfTMDNQAA0ZwOJSx6ymwAAAAASUVORK5CYII=",
        "anchor": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA6vhJdEBWx6ocDNeejy1R9kGSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABPElEQVQoz62TsUrDUBSGj6YxNFaxiKvxDW58Ajt3SV2cFFzsIAh9AKFrFzUPoNih+BpxEXHSRdGtbm7Sa0Al4u/NvbkmuZFOniXwccg55/+4RNPKPXgYVuA6sGyyRQbwsQHnIapnwHPEAT4NuIGegzcDvmL1Gd8GnEn/uWTAWgp3zZ1uga/K8hbgV+8E6H9h/XEADI7CEnSAUiJWs000q+Aa0ajpywMnbVpQ8I5GnjxWNCVD2uoC3T1yI9kuo/D1dCuLRczgoYZ1pqY1kFzle25HuBSfOSTF5SMZoMvQyaENLvWfqJ0VdPCR6YlzGGSiGuAdDW0m54g1PKxouIlJqJ3zloI19utemEz8FNp9oKWDCgS9B3bE4XFu0kNWvGD0VMObYvIvTPYdlyVdXAOH+xWb/fc/FJ89TX0o9AN3pM8HG51H4gAAAABJRU5ErkJggg==",
        "compass": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA8moJG8ZVqHwQ1o+Z5jtvt7JfAAAACXBIWXMAAC4jAAAuIwF4pT92AAABf0lEQVQoz4VTPUvDYBA+G0mNX1gUdEsnwUk71LmL4CA46CIOER10a1w6CVUQFweL4OLkP6hLwUXsUHB1d6j/QCK2lUp9vPfeN2kLL3pLLk/u43nuLkR/2OjR88lFYRhbr4Ktez6IbcBYo4+l/BiMsjHmlfl1d3G/xo/OigFvuNqScq658o4JDJIsrtPSoWlgO660BoTiLMdf2ZwAH0Lbx1aCUR6RkjCpHwo6zGQ5pM7upk4gWj0GZrnYJ/tXuNNhSsEMjeOL36pQfJwzURRSCl3uA1QYzGuZe+QBBXLRIimC3gMi5hbwlzF8q2wfr28T6LD7hFNmpJq76FVoCm3RUmeRbZHK8e/MiKjI3TSYw49KDA2o04t4Ia/JLXS6blTG/fSjNJdGQombXzYhWoSSkHc1dTUtIS8y04ItqGyRKQMZUYssyaj1QNTocsD8AZk9zJkhpzIlsxEzZFlHsqRbs4fBxXlmcfYVO7ZjsJ4NObYDs55i/2ijxn/nbf8Rhu0Xv1cT+2778dYAAAAASUVORK5CYII=",
        "map": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA7nwOCqrFi3hmM+C5EIDWGFgCAAAACXBIWXMAAC4jAAAuIwF4pT92AAAArElEQVQoz2NgoAbwTJuCIWYk//+jMphlkR2FEPsPEQXJLkCIgUXBrACQmBNEDCgaCmYJAMWYzwO5+v8/QZXr//8AFGQHaeT//wFqMD9YkPv/x1oGENNDHsZiAJKfGSBM//9fGOCCHzCIUUEKBRHhaw8XRMQEkLUBIoiIMxCrACyIiF0Q648BUJARKR2AWCqgBMKDlGL+w9IZlzw8bcHFGBiWbmtGS4+EUi45AADJ+Rs7zsucnwAAAABJRU5ErkJggg==",
        "map-pin": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAyeIFtWKhD/QrSjsdeolRFdXWAAAACXBIWXMAAC4jAAAuIwF4pT92AAABkklEQVQoz31Sv0tCYRS9/kh7aCFECBHoUi3BMwhpS2hps1ojlJor7S8IqqXlObdES9RUS7PWP2BLrTU1tIRmZlqd7v3e53tPA8/wuJzv+84979xLNACBm5ed9T7O2ARjuuTlortQaFY85AU0jl1uRJ4+bIjEvUPmgIkUNzsDPrpcBDhyTq81uYeWLiMWZjT5hDZ/Ty75c4UfmwtbeCZaA6aIRtEqKHII9QKlxdAWhU2sKDIoT5T7X5HKKHIBX2LgcFlan+JAkVUkKYR6JWoiT358K7KMGNcdaZ0knxTKRoaG8U60iH1u0HZIP+uyXtIh7bopDvQpyatP9orxVbDHqugwfBxNICE+aymOJKbTrBHdCTlLlNCJGmI6mgUaFfkJPaesPDEet0si1dDRlbUNZa+jq6DEZKdo6jyUaN6uQo4k0Vt3XjlJT2NOD8mwMOYujSUWxWzLszg51LhVOOGOnWReiBMVIRN0FzHLV/lio2cV54HJW2Cph+RbdVMJe1GUlOL96y0ppfqXPi0L8g/nrzQQf7uy7m6LwsXOAAAAAElFTkSuQmCC",
        "globe": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAD9kbanvK8J/5jgGwPVOMP5oDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABNklEQVQoz31TMUoDURCd1Q1IUNlKsLOwCKTYNIrpFlsLBXuDeIA9wgY9gIi1JDcQxNLCG2hrZRovsJiskYTnm/83rEuGTLP738y8mT/zvsgKW/+6bl106thBDFp+/h87GsDZ9KbCnjOUVpwssOCNMQoxfhaV4A7ZjpHH2CfzZRmYMquHhw+MyTPxoS/AVZBh2EQRHQKvDjwlUYMAHQnpv13bGXmeMBbpoU3+Qq+woZ9P3InsYq4hfYJdTXjU3038Ktm9+CSJMRLZxkQ8Ec+JBJiyk2CASELkrKPnLY0RSfGuno7PCfGj4C2T6BlJQ9mbjoj0Q615xo6WrC9ry+CeDZrpZiGzJbN585r2QMzRVUPuVkM21+EWFy4Wl/rF2SsuxTCvicGUjS0wCSspJqtFa8vbfgh1+wM3zWPGGzGTngAAAABJRU5ErkJggg==",
        "earth": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHA6W78pqqVTXfLZeRTCklA7AAAAACXBIWXMAAC4jAAAuIwF4pT92AAABqUlEQVQoz31TPUtCYRR+NUr70IRqaUmIgqBBh4wmf8JF22ownIOChqCGHAIlGiTara0l6h84BEFTDu21NFd4LbTo6TnnvtePjF7Qe97nno/nOedcY/45gaPlnYtYLzZdAU/zvBt7hj3JDjbiY3A3fCxY5XV183aJj4+4BefokRdjnpmz1jFHB88cctDwXEcZ9WmDpoBtNbbQgNtJ/660HWQd+17yuyJhgI803L2aON7sA9c0ZhiwIGnp8SBcvwleoWwCorJsoiqgTrACqph1gJYZVLDJOoAwixbRYKZW6RiImTDc3dQTa5DWoxTJoWBCEtHSNPkqzoxJ88/LoxeemmhJqEilMWnV3lNICPXSnWgLk0DGggMExpTbxOma14oEu14ng4/OGKRQmPwitnWBFS1QUPL8XYqCQ29QMU9mTofDJurwbENeaJ+wZrsh0rqII/YwvqT4m22yWeR44+N4lRQJOw6VXhPQjoMBnyx9gAJBf3DSp4wPtkfMZeAKKfjeXgZZm2ZeQbTXxgQPeHGQSncvmKxQ3yqya38srb/ebvLXh1Bc7/sQes8PmB5QvBZZabMAAAAASUVORK5CYII=",
        "moon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAmDvxDvmpboEgyEnYWOXKwgFuAAAACXBIWXMAAC4jAAAuIwF4pT92AAABPklEQVQoz62TO0sDQRSF72o0MTGglWDjgmAbEEthBCsRf4HFCFapNgjWIpYKURBrLa1MoWBnZR27tLG30MT17R7nRebO2uYU+/h2dvbcc+8SDUUbs09TebYggJccO4NSFrKq0PAnhHuKHOAjYCXgK65hKYB3SBtq9RZnEwKLRHNocDiONCZK8MBhDe/0b2WCc3VsgldUkGiZr3W5c+t6Fb8MRtZ1hOzYwzK+jTGJSw8n8WnOTWTKVOHoUd+M4tXZRTbT2YZxMYZn6yKBVZetpJL0sIye2/1ExypMKZEPcn1/esdWVg0jb5tgVJmxZyPor/hABqW8segG7eqxkN3b0iVo22E177YkutGNMypKbLrHRd1ifVG5gm/KrhqGw9O12zbYRFSEywL9Vm7AtOrBKJqE0np+aO+XL66H8wP8ATbotr2/2plwAAAAAElFTkSuQmCC",
        "sun": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+p4bRshXYJCFugw54oHwmTJnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA5klEQVQoz2NgwAssmrEIxn/FIvj/P5mCm5YgBL20oYL6HxNgFrHJf4IKrv8vBnNS4v9fUEHH/x8PQFg88v9FoIJs8v8nQFic/8EmgUHifwcGlkl6QAJsEFTXFAb2+////y1g8DyA5Cpu/f9A8GkDilOZ/oOBAopg/f+P6kXy/7+jCN7/H8zAYPr/L7IYy/+PBgwMzPJAV4ABc/z/rwZ8/8G+0///AMxl4ACa38AEMa3+vwKYi10Qq3asFuF2EnbHY/UmlgDBGnTgQH6EGshYowNrxGGNYqyJAWuyoTAp4kneWDMCEgAAacWmxdcKA9QAAAAASUVORK5CYII=",
        "sunrise": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA41QdpG9K+JA5C8JggLmvVkiGAAAACXBIWXMAAC4jAAAuIwF4pT92AAABGUlEQVQoz62Rv0rDUBSHj00taVGwKFI62KBD1+jgXEFnOwiOtTg5CQUHp8Q3cNK17r5DnJ18A/EJpKBmaPXz3mui9t6Agv6Gwzkfv9zzJyL/pPtXl5XgxoFtmDjGCNLANcLANTrWGVKIWLDgANoWrNQDKNUP7P5QsJEFK7df8Dp/oTcKVWyNVPBazxlMWFSxv6zCOuP8PhirMZLfqgx3H9k8dPJOu3RFLo5EZnn6bO8vDb0zaIS1rfinK81hNH37S1h5gNMpmHAiss/bd+ZBYP5dNq/sbe+oUYznUY2mS1VD18es3CM2pV6HTpkXDY91ppeqRqTn1aip4ZXOVCmysbomsjnUsHaYlb+Xl2BpHIqPo7gYFn7+N70D0z/N+nIFcXsAAAAASUVORK5CYII=",
        "cloud": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqGFU9RF6Cda46CWEljc0kxQyAAAACXBIWXMAAC4jAAAuIwF4pT92AAABA0lEQVQoz8WSvQ4BQRSFNxIUQmwlKkIrITyGyG6lUGlEVKuSSLyBYlR0Oi0KhVJodHgCOjWZiGwix87P7sx6Aae6+2X2nvtnGP9XomTu1z9sQAC43RCLrMDk5jUWz0Ho0VdwCNBpoWcBMwVzoCxd08JDZQTGPNgCQdYW3jYPogQLHzqoy2iDT+0uQoK2hDGvAjpnUQrUljBqscIy3Ed5XhlkDkm8Ajgys17DEwafesspwr5/oNefG/5dut1CRtKtbSRUSUJlnPXifZjW2xQ6YacNRI6coKKNzh8A9/CG3FEPHXyCdRRrXNUjxFCDxQnRm75iqaV+DFINW53NxRQ62H+/4S/EJKxUOB/KSQAAAABJRU5ErkJggg==",
        "cloud-lightning": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAkwssUPcbX3zLud2l6j5PBa12AAAACXBIWXMAAC4jAAAuIwF4pT92AAABa0lEQVQoz62Tv0rDUBTGTxOJsUjpIo4GR4vQ0UVUqIhTEaFOkjiI4CT4ABUcHQoqTkK76CLYR6g4FwsKDg42+AZig62xfJ57c9MmjeDiGZKT3/1zzvflXqJ/iIWb7ZfjEbYOEecxto8griNMbyvo54dwEfg+nN27Ap4GTGvgS0zR6/CtEKaAbDzhWMK7ymbwEcIWTlWWQ685LXfQbCwrOCZa2HA4y8Af1GwI+sqJOdiSqCyg54qa3aGMwtoJ8Ew0ic+Y5opYmRqBJjwrsufUhap2wH30AjauRiusywACc+YVLOOOqC4eUmRJQXagiI5sx8aRGuT3hGyX0so4w4Yrp2zJVXIBzQWyWdwZaW3UxEemGvRtgrtihy+bLu2wJ3KQVtGnXeFFiao8wZHQaHW5B44O2cC9Emg47DrHI1W824gPWmEFLFp/i5+dXGhC3MjNBGMl2QRMo28lYHHkD6gzUfuljpdPQvPhjyvwA7cixcZQXZM6AAAAAElFTkSuQmCC",
        "cloud-rain": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVqoRKJXBg+jX9z1poE6QCRrCAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUElEQVQoz63TvUrDUBQH8GOTKpJGLLhbcBazKLjFTRy04gNUEMEtWcXBQRHBQcUHyKJzsrn6AmIfQNDBxalUTEyD+PecfKcVFz1DuPnlnnvPuUmI/iFu905PDobsFRKXFVtCEjslU89TDM0CV4G3GVpZAI5zUxwEMkW1MDAyrAN2PJgA2hluwE9HHbxn+ISLdDSJwfxmvILi4jnFKSnhRlRDmO8Z13YWL+/n+CAYebL5Z9FGs7kPHBHp6Fd6PpRMvTQzqTYy+PJRPTIH0zSGgIbybVIAs4Kz6BJZaBHde3KvPcZ1deVJnxq4FlzDnbTN5zOOyKzhS7DHSdw2Z6ku2jWerXmc1OI5YdKcLdjxBRUrqbuxawi6kSCf9HZahiAgWC/eSYGqM0cjWOrij6hzR4w9aTsPzb0SXI688nmtG4LKy/CHyzgaVvADLm79/gt8A/Oqya8p3+zJAAAAAElFTkSuQmCC",
        "snowflake": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMATenX9wyoIDrGKnyQGXZyTVfKAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA80lEQVQoz2NgoAI4MhdC3/RBiHH8/8YqzsBQGJD/vwFJ8H/zlwYOf4v/SIIM9v/t/yew/f/8/zOSmfL///9/wAckPiLEhFT+//8UwKr//7+TIlwQyPv/m4FhP5D6hCLoysAQgiIoBOT9YmBYD6QQ2hkKN/3/xsCQ/19bHNlLjP/BQAAuAPIM0KVAAHJlYQBYMPiLAEKQ0d8U6nJ1hPYiqPtL/v9kYIZYZMAw/787UIh3PkQR1ElA8PMCAw+E9T+BgYENyjyAXRCrdqwW4XASVsdj9SbWAMERdFgDGWt0YI04rFGMNTFgTTZYExjWpIg10ZIPAKkcCH7Cq+FDAAAAAElFTkSuQmCC",
        "leaf": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMACyhNxZDW8hQ9p7Vk43qtq//xAAAACXBIWXMAAC4jAAAuIwF4pT92AAABcElEQVQoz62SsS8EURDG3+26cEeCRCXCaiQqlDQuFFT2iB4JiWhWopXsFkQjodNIUCtWNKJyCo2GxB+wQqMjnL3IHZ95b97u7d01Cq94M/ll5s18M0+IP5ybl0a2hdJ+PWtxgKXGQOCjjpkBSvisZbs2MIkwQVKH85Rb7gQ6ImTcBpDnUTiIyhu+QjgXwkdBw1eFwjnl5pl1SbT27El/HMdcg6rOWDrpCDlls8BD3MUQ7gVnFL0Y7mFd2QCr1X77GJqAVYXteJOmtUaujmzGewLqQmyMEaGr5ticSSUhD2KBFSkN3cCwgg5bGWk6uoUM4PGbi5krYENwK2XdRIXEh5au86Vsk5rbLK8z0PNISzYRD5Ez7ohd6r3b+FFOG7FI5wBUz0LsyOwT5W4DRZbgY5P+wBMtYMwFpvkZF4UDil0+deQ7HGjSlzBs3jC+WSo1RFV6XWbXumAWFbp7LoitxF8zzbpSg6P9iX86lRf/fH4BcKTZpzZhdhgAAAAASUVORK5CYII=",
        "flower": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMACxvF+Ydmdd/muVdBoDIP2764AAAACXBIWXMAAC4jAAAuIwF4pT92AAABIklEQVQoz6WSv0oDQRDG586YICQQIgFJ44mgpZpGrLRJISnOgNgaBMFO0drCxjaCvoBPYJMHyCPY+RzRiwSbn7O7dwTiWGWKHebbnT/ftyOyuG0fHO8nIvHdy/NtgTVToFOPTtVlvYDFhzhrb3r3lXhwlRCFO/Y8eM70Ir5y8WOyNWDis1NeRaI3+KmLtMhcfoWpBrIGD+qiATfqlvh2CWXoO3/Nrp4rfIrcj2JIqh8iOzwpWGKsJboCMtTUdY7ylzWySzhLec9fuprVNMyYjfKavvswgN2iu5+zHMB+MadntAy9JpwUjHLuE3c74x5UGotOM1PJBM10q5E5kjm8SdMU5F/p/ohsfof5ceYXe0aNsAwbc9LNrY25YOYq2ku7gP0C80o/i3wSlHoAAAAASUVORK5CYII=",
        "flower-2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAo7wj6XT43GMyFUPNjkwJwREdAAAACXBIWXMAAC4jAAAuIwF4pT92AAABYUlEQVQoz32ToU/DQBTGHxSStQXCyDSFCQRmU0zCxBSiExgSCAn8ARUYgukcGEINmgaDwEwTEjAoBBgSHJCgSVpKCwHycXfr7ro28IkvvV9zfe971yP6W0fl1dSUTgDMC1NMs9k6ElaXcAxSVxIeItyvQdiHhDVM0hCEhRLaqJMGYZGEDogmgCcixBK66JIFBGQikdDCdomX7jTYi76OEc9xuOngU8JxTrYWuN+pRHy5NMI9lyisFRLtcbKTS6Q7QOzlE70Ay4VEBuAXEpkQNpCIGhA2kKjKC1ULiXpSifiIegoyp1lykQDMOtkz1l7rADNFRsv356xF1uzZermdwg32sWsfMNbYw3u2TAtYyZZ6REY/cnvztke+K3J2i/gyxNaWf4m3FA4j6hr8t/FNGzMpZAMOvFNgV7fYoEn1lEwBs67qiHWvirdVpos+u8lmf3Y4iqcHb4J+UGk+eP9cFfoF08A0Dg2pGV0AAAAASUVORK5CYII=",
        "tree-pine": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1Tmep4ZCirTQPaRYsAuuM5wAAAACXBIWXMAAC4jAAAuIwF4pT92AAABI0lEQVQoz62SsUpDMRSGY622iIo+gUXdFQdxkSu+QH2DKzgJBV3FRfAddKy7gqPgUicHJ8EHqG9Q9KpQi/08uUmuOW0RB/8hOXwkJ3/+xJh/0tLaMJtq9WpD8BJuB1m1Bb2TAXiKaEOzyYS3OtmugvtwNw1nMas0eTcmpXsYwQmYM2YMdiJ4TF/WVDrcRPCATJyXEj4iOA6rYSxUDnBLW7fblX1r3c7t2P6R3yddzguYWuuqkIRy61ZiPyRVKk4t5we60HHnGFOHCxWH61lEUk34dNU1Wei5B4+umoF1b70ZWtqmXWd/VlIPUNJ/zosVXn5uvMCrnzcXRcvbdnzyK1KUnLu2hl/h1WL5t7uat4J8elD/AUb8z7/DTn8EbNz//v2/AQ4kuK3C8ojbAAAAAElFTkSuQmCC",
        "trees": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKnyiUHfyR1wDpm3XCxgIFBtAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUElEQVQoz62SMUvDQBTHX9RCjFrsUnBSXBxcFYpLhG4ucVWHil8gjuKSgNCpQ7s5iZNd/Qb6CaxDNwcVwb3GJpQqf+/e3aWnwUHwP+Te++Xdvf+9hOi/VD8psjmkcQEGwOlPtgAguyzsFrotVG5GeLPJ8z7RXtwFrnPk1YE7sboh3nP4Kk5L7kXQBHZNYSh7DEVU9rGi4QxwFCGVkY9jDacxJoc3NiadGjgkupGpgE+KlfigR9l4Krd/BmxzkejfM/Z7yGLuViMy9l2gLdcXjNj+QCaz+KDJ2kSmXI4YltlpC1AVY2WCayIkKknYW5df+nokITYq/c5SyLcPdIdlaMlZzKtFOmTxB/Ii3aLKLNnh5Erb9h7WkK6fq/sJ+1sqcuSVS/1ORSjApwUD03BoQd/AmgUjAxct2EK6KnVBFnS+/x9/gC5PXQ8210HbPH7XF7Oy55XOQtwvAAAAAElFTkSuQmCC",
        "mountain": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMABOqbREimHZHTUcQp83BVPTN5AAAACXBIWXMAAC4jAAAuIwF4pT92AAAA80lEQVQoz62TsQ2CQBSGjyBgQYFu4AS4AWygGxALa4ydsXEDHcFFjCPQWjuCogkS8/sOOO7B2ekVB/n53/eRIwjxh+WddmZo42WGYxRmmABHI4yAQz+zQtTQ7UWHDlBBvRAxk5cVdA1MmTxPCUpFTJh8khF0Q5ScyacuCiq+cWfy2AeuwBK3oJXTbUqzz5HW23Ioo3AhQVouhEvFQCq1XAhfFuvnSk77noo1ScnpMqg2pXf0e6gCG9EoDqc1a/QJO4W2EbHzUiyLn6zSc3lb6cgVrCNX+o5cdh59eUPryhu9/Oa9NRdDM9x9D71zPytXP/4CH1lK0tZq+yc/AAAAAElFTkSuQmCC",
        "waves": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9gyeiNTnMB5LcVuwQMTKgZO2AAAACXBIWXMAAC4jAAAuIwF4pT92AAABU0lEQVQoz2NgoB2onAGhdecqwISY3P7/jwYxauT/yxQA6cUXGBim/QeCFwwMLCD6CwMD1//PRcUg9v+PKzTjwYwFDMxg+n/OQwj99ej//wYMvPIgtpQCx3kQ/W0Cw7SPQPNKQfJAw7lAskZAS8Hu2JOYswFEaz0TNWegNeB1tmoA+3eLySaYGCfQK3+AokyOQI85MTBwPDRiYLIHOVwa4ub/XxuAYfDN2w3ixVebwb777wAJmP8frddBJFK25AMFOcAhE87AsBFEf1ZgUJYDGq4C1CMCDG5QiHydALNa29kbHAUci00u0NzvxYFyi0A09zGx0yC6E2i1Msj9CxgY2OMhbuaVz2TgzAc5/E8DKDyAshdAURwDie7/cscgtAEwMYDAv0ldkMAwZ7cHJgYGf0jAMPSB6EygeVZAi9gP/v94HGTjVmAYIZLczUsQRu90GnoaAKwq4AeAWAqBAAAAAElFTkSuQmCC",
        "droplet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAe2P054gmu9ifBEYMOBIlNpqsAAAACXBIWXMAAC4jAAAuIwF4pT92AAABJElEQVQoz2NgoBLY4o0pxuX/ZQGGIO///xcwBFn//w/AEFzx/38XhqD+//+fMOzp////xwIMIz/bYxi6///X+f9/o4qx+f/3e/L/SwKK4BWgK4EutUVxuf3/jwwM8v8/I7t/M9jlQPdbI8S47f9/BdHx/z9vgAs++f9fAEQz/v/vBxecDzIR4q3vcN1QhWClMP3scHmu+v8FUGb+/28MGEx9uDRQEyyo4mFGggz9CrdcASbI9P8nPkGs2rFalP/fBiZ4GO4kDpgvQaHXADfoMzTI2ezhxvP4/++BsF78/3IAEec/wErZ+pHinvP/f0OgCh7h//8nIFJC/f//5kKKxf//f0dKDyv/Q8Es5OhUgYg5ocQ7jwRIrPEAWrpJipyqhjf5AwCUupvelQd3TAAAAABJRU5ErkJggg==",
        "coffee": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlQe3/mddmA9kLLGC0TkziRnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA6UlEQVQoz63ROwrCQBAG4BHfSFBPoHgBGwURLO2EFHY20UbBxoBgbW+hRxA8hKVHiJ1tCu19BXzBb9xkk9WsYOFfDR8MM8wQfUt1Qcke0WgmovGgMvQ4miICVEQmhOMfUTpIutKv2XSyfvoms7AKMefxC2N4z2FtY+QDkbExjWOBx0BXw4Xh3puZQ76EcxDDGswA0gB6EKdo/4iydukg2UrS5e20JcgO8oHO6aICrrB0jhzByUMV7u9SuHFLwlo7VQKW6WIJd7dSVLRqrKqouPKmnfCKOceE5tndf/yWm6X7qEzqzBpD+kuenjffdGVH0IMAAAAASUVORK5CYII=",
        "pizza": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA8xptlcCC11cKqOInRDf0mcV5AAAACXBIWXMAAC4jAAAuIwF4pT92AAABsElEQVQoz4WTO08CQRSFbxbkYcACrUx0IUo0WriaUPsoxA6iP2BJTKRTEhs7KOzBH0CinVYY/wBbWJhYqCWxkMbGxmx0s+qCxzuzPBY0cauZb+6ec+bODNF/38ymMYyUFDA1zNYBOJXfDCgNwGUmlo41L0syO4w/4dLDQipwRHSClgceAOMcScdXn/lZL07XXO70YQ2mRgvC3ax4CqfJx3VQcd9XdAxFB+yVTC9TCLiiW5YtURmFDkzANKKqkKVVfHegzooPwDbRKPDuMh+gRVQ5q6EbNAGLFnlBisN0YQYxVnjjURC2iqbsmQqNFUSUV7RqyLnJbalAwvu0jKwr+cEGMZrd4E1oS/h0lwsRtlHqFsNckEtkSs0v/U3eTzYgoylAXChkeHaHdlQ2z8dVrMDwlEZgNlQYwtxqsAIlJ4jGuClFsYsAb4IVeqcCcXYR0Vtzixuu7FYCAopMj/ISWPs0x6rPPGwzDB/XJZ4sih9v8p3mRdKqxLiQx2B32lzNS2juNCnccyWaP5PYOa/o3kv24mpw0Jzn6nQdByA7pmR1c+g6V9O98xx4DHvNv1/JD4O/I9BDuHNMAAAAAElFTkSuQmCC",
        "cake": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVqpFHHO+jfkO3qAxzut/peD4AAAACXBIWXMAAC4jAAAuIwF4pT92AAABH0lEQVQoz2NgoBWY7MDAwGPAwMBiiRDjXN/MwFD/nYHB4tcEuCDz/98MDP0/GBj2/xeAC7L0f2VgyP/LwBD/wwGh3zqAgcG9hIGBdTNZTsKmHWLRN1SLGP9/YmD4/5+BQR/JSUQLcor9/6Wk9P+/ktL6/4kwf9r9RwKPIWI8/ciCPw6ABXn/o4ALYEH//63igYKCoiBcGPH/C1jQ/n8Cwh9s/z+Dafn/CghBpv8foYIvnoGcd3rF1QlIgv//f5rAwAp0xBoUwf+LWfJB7glggwrWg52XB3bP3/z/38GC8f9XngUJ/JMES3+F2w7ipjAwvwdSH+GCzPf/PwUyvfuRBRlYbCBJxQxZENPxGIJg96GAbw4M7P8xQAF2QazaKQMAxXoCjR84IC0AAAAASUVORK5CYII=",
        "cookie": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAkx30xm0KTKbWEzzkgGApxSCjAAAACXBIWXMAAC4jAAAuIwF4pT92AAABqUlEQVQoz31Tv0vDUBC+VvuDlkIrDjq1Uh0ERRHBMeqg4NJMDg42m7gVQSeLOjg5KP4DjfhjFlwEh246aUUHR13EWdJCi8XPu/eSpmboDbmX7+XuvrvvQtTDwtuZUhAbKwC/AewMbG0KzeZ8LGIICKuKNNGdxqLHjCwYsAUMyQXbBdBaowpKEt6HafVhAc4qURbz8tavXRw4ZVdF0xJuGVWsiLql7x6/bI+2gSXxiRqXm3PBOJycChpn0LF1+JS0Iumjr4yWdKF3nJAmkihX8KEp8YE8ylk8q1OY85DX3B7u1SmGuj+EczSVT+HbB1PA8hVJtoYGdh+44woTeBKa7nBrbX5MyAhLATAhU0zr8FtThxMlhw0GpVDYaPjFsjAVpZjLRFmBcwr5aOVH67IlzSAnbZq0oVXcxDVFVDNqIKzokXS5zxeSP6/ZFzkqz0FFzKiWHAk+5vzJQ9Eh7ctx07J0WjU0V7jwjit3wxUJix7JUXAtbxnMzlIpuTtrw3bJk1uh7gVb/xxk17QCqyi6m/4QRlzUGehe5UnRAa2X/wueKA8dvNm9fpU/gqDyon0QHuAAAAAASUVORK5CYII=",
        "candy": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1Xu+DEeuc/ibz4IiJdzbn9OAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUklEQVQoz4XTMUvDQBQH8Gu1jbZVEhQXB0vBUeKioksUquBUUUE3Izo5dXFxqYtzBN0qWBB0tI5uXZ0Uv4AfQey1NIr693J3ucTL0Df+eNy79+4dIX3j6DVpeQdnCRwGsHis4R5DdDb+ow2HaVXHyTHgXEeTPGM5guzdZdljOIBuZONBEYYGfIXb3HBK8kBRWsYR6FuWgxeJW8DSPmQ0okQzhQ9u1BV4AI7ttwDrwgqeRAO90rQ8cRSY4piO3ecQvzbHLKjCe1wJLKCjsIZGmPmp8BquwBx6CitoCXzCl0InzHzHmkIPRVt2FPa9WaqhypENpCXsMWjtR+K8nK4YGu8IVL5kLhzYxA0wJ08cAbUsT3iYSNJAkwwJXI3dxyQpbitubFdmGfrl9ZPIyCC+GbYTq7bwoKMRlNUxUwmKdLWt3LlAYtVY7II2k8s+c9v/k/wBvnL9hwIUjEcAAAAASUVORK5CYII=",
        "ice-cream-cone": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMArPlXbRFF44LazZcDHTVqfFf7AAAACXBIWXMAAC4jAAAuIwF4pT92AAABMklEQVQoz32TsUoDQRCGV4xBEUVbEa5SyxVEEJv4AMqFWKQVX8AqnRDB0sYHEA+xN5Y2IoJgm8LOxlab4BoMUfB3d2fN7KxwfzPDB8u3NzunVFl2T27WU/asAXMr2bhllq4KmMOnH7OqxvB4o4DZi+AjzLZSDxpn4vSyK/vifAdHrkzii9kETN1XjfoIvmJITYHzyD2grs3+JvBOXQa0AqxhZZG6+zY+ArwjN/m/y2ANg4t5nwU+3kSUFl9pFB7JG8Mr/s4Ml2s2m3/39elhyZUGfiI4RTPLcRrBCk2kwFYE7cystRomyKY5pcaER6kDZ2rgU0BvysW7hdfp8GB8ZjReZmG6cm8yXE8nHm9KPW5H+jkOE2hNqcea3Ny66dZm+Odxy0VLJlKBGFHI007pj6J+AcBPt7WLIMduAAAAAElFTkSuQmCC",
        "apple": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAoQ5V4oM5crPwkmQj+MzbPJnDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABWUlEQVQoz32Tv0vDUBDHY8SklFLsJA5iwB+4WUQnB0FxESGi4qAIRXC2XV0U/QOCs2A6KI4OIujUDq4ODjoJdXUqarCN0n69vJjkXZ96wx3vw8t97+5dNO1f00tFFQ6jocJBvKrQxqMKgSrXmMqdFwBjN7diRSwzAMADbAr30fVNSPYQsjEwOxDQARYuSy7g902fAs2A9QBzFEaAZQqTwBKFO7SF5M2xKKSOJ9HJLO+WGtNryMuwGy2LnNfZbp50Pjm8IKUufHFYQS/Bdw5nBPzlZrpz4Hsoa6YqVKSSmhw6VFIGPodu8AIuf4bwkgP23qZIV8GzDLOixHF8yHAHb+RTXN7BPnkDKCQsOtXlpFm0f7I05CZDhRRa8fdGTaSkcl0savr1y8mhpd3Cr0YT9Db6gz04urLj6ablBSkn+xpbsrgm7cz81ugqbY40h6H1tSBsn038/aN8A0YH1SyxEmcZAAAAAElFTkSuQmCC",
        "cherry": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAGZG+fD8rqGgG6NrNV/RGu+UVAAAACXBIWXMAAC4jAAAuIwF4pT92AAABpUlEQVQoz32Tz0tCQRDH1/KZgoJQkBCUVBRBUB26BPH6cRaF/gA9eZDo1yE6BCoU4SkJgqDoEnQL6RR5MYIOnewQBF0i+gMe5StF7X2b3fXlWtRcdvazMzsz332PsX9t8SLk/wUNoDb0gznAbb0V+gTEagtsk7B6p8J2ItM6YKrwmKCpFYGgAqOg8imngTcFhrHJcxOAcquObV7clcOz2qafylQzS0q+D3W6FrAG6LTZkcm8slWkbNiHD4q2DA6DzeJXzJPDVk6BtE/xk/H9+fyLfacT1Sxjy3hVh+wVM3tRUWFStOxE2Qau0ZN+4IaxhzysqetYo7CwiU65moq6qBUaTlBo9sPeCRZwFkA5TmqU4kmkH0kE5gJirCvCjoBbps3Kvd2Gz1Y3iRmqU/kWVDi7VKkDn3J6ICucJ6xQpHxUlx0Zpkg3SsJ32+LqtNJdEe4fApd81USGjnO+GYN8sR6RGUWNQrsbX5dWEBPR7KXQjsFntzbudTm7R5cjnybkWhKd7Qm/7ncUhTMiVV7g32WGsQP+lJO29oHhQdGWNreW/vNH+QJFajZG9l/A6gAAAABJRU5ErkJggg==",
        "grape": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAXfbdpZEPM8wdBUqAtXVl0rPxAAAACXBIWXMAAC4jAAAuIwF4pT92AAABqklEQVQoz42TPS9DYRTHj6hWbyMRiUgM6iVhILlsgrgiMViUxEAMJRKJiUFikTCQ2Comm0rsuhhYii+gMVj5BtLneqlQf+c8514tkzP0yf3lf95Pif5lianqr+jmgTxJPFZY7A6lRqIaYKwCnwCUF1kYwqXZmSWIFVgYwBoX6AQGXRSTP/DWqnrpCD5CmLCMk8blSSmshbm+AdaJPKC4bHICt9FDMVE6HHsgekFa7piIhqhB3O/DCqeJUvAXHgSWKVDuEGVsMsNRGy08xidFtIJCPCMKNg7V5SFwPcS7hU0K5oAPonq82SbV84pLe5GiLTy0rCQiP0t5dAtMo2M1LbAOGN1yURDocRERGNLaYbhdcmCy2qUOq0gh5PmYfRVq7epubdeDWSRN1LeSsuyZYm7QZR6h9csSpsMFsU1uWJjUuecDTw7TLj+idDyUeBqvOqwgZgIm56QErgF74/Ale51M4YxFchth7RF5eJ+tJ24wLKv8EgjjwvCOhvVk4B+EnvG2Ft1a3MVIc3XXlUMy554/X3XAp5rTyf46cj4jP/f38qPNE5f/+IN8AySsWsR7heFsAAAAAElFTkSuQmCC",
        "beer": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1Xj9L9lM9AMSZF+H6CfivndAAAACXBIWXMAAC4jAAAuIwF4pT92AAABV0lEQVQoz2NgwAM4td8UYAhW/P//cQKyQKpL97L/QNCVaGIHUz71PxL4AxWMB/N+Z0BEE8BibGD2lwUM78EMT7Ag6/+vN1eH7mVg4JKQqVzy/xtYkOX/X4SdPP9/QwV/IgTZ/v8D0xxAG2fl5DIwsOekM8yAWs/z/7+H////pqJAwsL//3eIB+2R3fn/AcScEmSxH1C/8tr///w65D+QEPn/XxJmpTzIG1XqFxg44/8rIAQV4KyYAgzBfmAAXoALchkvYNgSywByiC1ckPm/ATvQh6AA+wEX5P//gen/RyBrKyzwkAUV5P8HYAre/2+AKTj/vwOm4HosKnXtoUGCLNjy/38BmmA/KFrR3WmPCFCEINBHTQzo3pT/fxYp6KABIo89POGC76FhAEpWC2CC+f/NlMBA5///CzDBeqTIREpAcPAdkYLOw8Q+L0AIsucJgoG0Jp6sAgC+zCc6UICJKwAAAABJRU5ErkJggg==",
        "wine": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1Th9xwIji0+b3+hX83k4P1sAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCklEQVQoz2NgwA1YCwWBQDwARZDvPxg8QBHshwj+QBGshwh+RxG0/79JSUn9/2dkMc7/XxIYGNj8/09AEmT//wdEnf9fgCTI/P8TiNL/b4BiuRuISkGxfv1/ARDF+P8XkqD8/wUgiuv/RxQXNYAoDmQ3sYJdBHYTwvdAFUpgANUBBkz/4UABLsiNENyAXyXH/y+CYIBsEdBJF0AUL0ow1f83BVHBKAEa8v8fUB/r+/+uSIJA692nZZYgWw72PBh8RImOHIjgMdSIvwwSs0VLDWyK//8LJWAkkv//saScARQMUlL6/19JSRUlgflDvPkFOYHxwGLjAJIgF0xwAbL+hYKCwoaCglJ48goAuqG2awoey8UAAAAASUVORK5CYII=",
        "gift": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXsi9kFX7TKLnKbGE1zVqsVAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCElEQVQoz2NgwAXYnoiUgeh0R78EuODS//8/b2NgyLb//z8KJsYF5Pz/kcDWD6Q+L4AKpv4HgQYOMBUGFXz//4+K/f/f+/9/djr//x9U0P//AYabIFVzGXj+f4EKyv8vYOAFmvv5AgP7/49IKhnq////zoBQyev//4e7kvL//0ZKJf3/v1yAKkQBYKXc/9HABqAgK7pgAFCQ//9HwamRgoL//wuCaPn/H8CCH8BG//8PpvjxCf4UBAGQdiCYDxbEahFWJzH0o4r9ABut/3+SEhD8/w8iNf9/ggoKIGxnHLaC6/9bIQQX//8FFkxGDSUDsCA7qmABJImcRxb7A01LfM0IMYsHDBQDAFlPRG8eigyYAAAAAElFTkSuQmCC",
        "party-popper": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAEHRSTlP/APZa4k6TPaQQHYBsyrYwWthNawAAAAlwSFlzAAAuIwAALiMBeKU/dgAAAbdJREFUKM91kztIA0EQhn/O8wExwiReziQ+TsQ+aQStzkIFbRKxskoUxULQ2GiZpFAUCwPBKk0srBU7O0u7aG0RGwUrg2LtzO5dHj622D1+vp35d2YO9MeCd9rbRLHNKlF06rQpXuCaRvBA0TXgTokrc5RCN4UwTp8ACkp0TSojSBFkYw5g5HxxDKjSPkfA0gz516mGHH/tItCWnepI836F53bR5etEeSQ7SFP2GhrR1ZZ4eUJ08AiDyl52+nqRu3H2OMCOtU/bwSQf7ywu8tv0iwbZMefOAPMlsr23pxiZFFfTbVWqowb2kjFKLTHq4APoovNXosrWhhbjXIwElO04F2RBiSH0UdhBv3oRrzS0lSQtc3HJEk37zEhAS1AL5k1G+3TRRItvNLYuMS0YHhpodXMUPSlB98DN88Uz9FqC2hrdV2Ies+SjDemeiK4E9NCC6jOkj0wJWnG5QzIRYB4aDTqSSWYHUkxBE3KYJS97ChOMhusiHvuW8sgy5Qh365vnYubCqg5mujmfwzDtomhPpdbQRhCUghg77ZM8pK9ed4y3irdU/THzdRhHv36E8OH9f39Hx/oGEadrH35jyd8AAAAASUVORK5CYII=",
        "camera": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVapHHuBht80weZQR7Z9MIl+CAAAACXBIWXMAAC4jAAAuIwF4pT92AAABHUlEQVQoz7WSvWoCQRSFB10NixtlsQ5ZtkmpQnoXxFoLsdVGCNgEi7Q+QvZJ1CptfIRAHsDUqfxFMcjJ3Du77szUySlmLl8x5957Roj/k9vw/WpssvwrpE51A96DtdOZt1LwstRgCZiE4QOwSInT8Oc4UyUvvxqxL3t0qSywG/XQ5NfYN5+6eQMqPtVLd1QflqJIHm+Jqzcmt6E0PivQelT3XLaQw4brEdBP5ghSmKPXAgu+E/wxoQscp0BswDIOkTPAlwEL1HKT58pgBevk0OAt9kJ08GHAG2yFqOHZgHLYlyca0OhTZWQ13ybYs6AjW99GFhTu7Du2F6KnHWT7TEX75M1r4s2rjHTJjJI0Ne2uuWfi3OmHaFI/5O/1C7fU+bEdNcRMAAAAAElFTkSuQmCC",
        "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FXUnh/yWxAKO+ljrWaM88tJAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA7ElEQVQoz2NgoBSwOsv/h4OPJgFgQbX/KCAJrDAfVfAbSCnLfzTgABRk/v8H2Ybz/w2AJOP/D8iC/P8FwCRQkHPVBLjgByjJ4fhfpAFdsBtovgW6oD9Q8AuaIKf8f+P/HyegCnL9/8xg/38BEYJw7RxYLIrdvzcAIdgMdhITMGiS0B2vCApPfbgg2JtM8v9///8vjxAEAcX/HwsKgYqRBYEKxUEEiiBQoQKIRBYEqhGCUEiCEIUMDEi2wxQi+whiNbog2Gp0QbhCJEGEQqggKIoRCqFRDEwMSAoZ3oMTA9ZkgzWBYU2K2BMtJQAAvVknlklAc70AAAAASUVORK5CYII=",
        "film": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXYnx/yyPwDiHdSsGTrjZFeAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAkklEQVQoz2NgoBSwOvf/h4MfJgFgwWP/UUAOWGE+quA3kFKW/2jAASjI/P/fpP8fIcbL/9d8/98AyOD4/5MJIagw/38DkMH//wOyIJALFvy9BSHovR8qCATfIYL1IDZc8DNE0B5FEFPlr7UIM2+thwpitZ14QTRAFUEKnTSQQYc1irEmBqzJBmsCw5oUsSdaSgAAO/B0NLnvDcUAAAAASUVORK5CYII=",
        "video": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqVR9wB/RPg4F9OZYZ4yySNvnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAtUlEQVQoz2NgGCqA02T9fwj45TwBJhj2HwFSYYL+SIJfgHzFpwwMTP+RQQFD2f/fAQzM/z82QPVwyP83CATKGDAw/v8Dt/P8f2GQpQJAwU9wQf3/YIegC/7//+09muD9//9/39RHE3z///8LBn0MlVsZMARBfAzB8/8zMQXf//9WgMXM/58n6GNxZzo2wf/+GILeMG8iB4iEPFgQLeiY9oOCDj2QG0GBjBEdxVdxRRzWKB4aAADBCdSyz5X6dgAAAABJRU5ErkJggg==",
        "palette": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAkLPcx1odoWkO7zl9KE4PVhe6AAAACXBIWXMAAC4jAAAuIwF4pT92AAABpElEQVQoz31TPUsDQRCdiJcYYiQKYqGQWIlYJEJaOdIIxuJsBJFA0lko+FWkEZJGwcpALC2ChSAW8R9YWXvY2tjYCSEXjXIJPmf39j7EkFfszb6bnZmdeUs0BOFCufxo/uX2dDDs2SC3A4UlnxtruiQWXS6a5l3udGuK/3XuFXnJ9rkwJvjvp3I0YFcdM2YAr9IaAVbF9/napHHgTpIXsGpxDqUbGaIWOjVRdhNrVOmYsfZyj0gDEkxGYJc0K5mKW0dd3iZxw+s+vin0lW1QBQe8raPP6xMyJDxJm5YXQYdXHVwPx5RJXyjahElhgNOFnYtEsEJpdtLw4TehOG9xuASX2/bJ5HGeipwvxMmvshu+pyAj3IJkvkdeTHFckNmcG2KXyOBE4nh+su+FjQElmaiFW4+si2pESbG5kueog+M7xUvE3zYLhtMleU3lJGCRaojEgzNP4ShbJ+E4rquCbZkmDiyUD8+UisQ4xHydaApicLJqOyAwd8Q6Uj7piqGIbuC8ks0ofgKkEtg2ekF5ulJs0ADRVgfIu//vIbzPnJjDXgr9Anb482lt5I2nAAAAAElFTkSuQmCC",
        "brush": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FVaa4XwxRjcQQuXoDH1FItiAAAACXBIWXMAAC4jAAAuIwF4pT92AAABAklEQVQoz2NgIAJsjvHAEOOa//+bA7qg4v///7+giTHLAwW/NaAKGv7/GJL/3wFdoRCD//8D6AoVGOL/B2AoZJL/r4ChUPH/zw1YFEqhuvGjAYRAAKAaYQhBQCELNoXx2E38gsXE/z8bMBX+/z8F0+p6oDCGG3mBgkgKuZcWgtTUoyjUBMcB2H44YP0PioMFQPuRAtIfJPg/BcVqjvz/Mr7oVrP+//aAgQUoKITkHHaw+fWgUEcAtv8/gOR9FIUM+/8ngG0rQBb0/z8BSJ5HiVjufBCXT/7/AgYUyxsYONz+/2RgQPMPEHxCFmSBCqKkFYZ6iC9Rk1/rfGBwlDYwUA8AAP72p9QZt94mAAAAAElFTkSuQmCC",
        "paintbrush": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAEHRSTlP/AFfiHAMLobmLRHjwzzNpxsdtkQAAAAlwSFlzAAAuIwAALiMBeKU/dgAAAY9JREFUKM91kzFLw0AUx/+0QtOaIleSSCtUs+lWVERwMfgJMmnBJbqIUwcnXXRQHBzs5OCgRSiIS7sX6aSbZhBBXBR00sGCH8D37pLaXvWG4/LLj/fevbxA/LGgPa+dfA/AQglmR4cTAEY0mCMG04MunrXRiaEztVNjMSG+UI3hBWB4JLriuAtlsAUW6eTiNysvl07JQEGnhPQkIjETlVQEmnZFibQpaAFDooxplT8uPkTSE5uBEiNYpnizqohE3CVrlyCpYlWKElotYF6qLxhW/XSuyEu+V1hdlD7BFhf9IJZZzQN7DAvM7n1hs0pbhiG9xHNAJ6muyKAYA7ZkWVLNIcXQauNOXYDVPNIy0TmwHUQqGlHx4xTUuPaVCsyp4vk6uKXPbYd0qCm4rvr7VLdL6uoMqcNqHdLndeOx+YR5pHCq3p0lutTjh4x80zNgDRi+c0lRmj1wFKgKexdG7yg6IWXdAPb75nMJ5luIbNAHi23MUDZtknlCsp4GuasH+sxTh9L+wI9QOH39/++Q6wdDz16LMHkz6wAAAABJRU5ErkJggg==",
        "pen": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMABNwaqx+k32F7yzG4jvNZffcAAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAx0lEQVQoz2NgIAy4p2UGoIsx+////00ATdDoPxAsRFOoDxL8hqFwRdf//wFoCr8IMK7/PwFNoSMDQ///BHSF6IIQhajaoQpF/v/fgKHQH9lJCIXKGArz/38PQFco9v9/6fBW6P//kwFC8DwseFSREgVcIVIs8v7/g6GQgf3/D3SrGRj2/3+IbjUDw/z/BzAUMqz/38DYg2oiA/P//zvO/UexmoGB4z8YoCgEuggE/higCHKCxGo3oCXU9/9/zcZI+5Y3DBiIAQC+jbNt5ZOZbwAAAABJRU5ErkJggg==",
        "pencil": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMABBvbq6Ij4H70Zj3LEbgqSIs0AAAACXBIWXMAAC4jAAAuIwF4pT92AAAA9UlEQVQoz2NgIAzYWiMS0MV4/f///3oBTVD5PxCcRRVjsgcJfsVQeGrN//8opnLP//9FgPH8/wZkQc3//x0ZGNb/D0A18WcCuiDI6iIGVO1gq78niKBYBFTo+v9/mf//LygKvwjG///5/78tikJHBlGwCSgKBRgY44EGoClkYPQHuwpFIUj7bAyF8ZgmghSWDQqFl2Ge+ayAEHwPVggMRyOk6MKmkPX/PwyFDOz/f6NbzcCQ/38iutUMDP3/H2AoZDj/fwHjPlQTGZj+/9/18j+K1QwMXP/BAEUhAwdY7J8CpmDpBrQUPf//nzaMtH+jS4GBGAAAn7bADHumb7kAAAAASUVORK5CYII=",
        "pen-tool": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA4CKfWvJMN6kM0YOUvWzdm8ePAAAACXBIWXMAAC4jAAAuIwF4pT92AAABiUlEQVQoz32TvS9DYRTGj7b6hWo6S9p/QMLCRLuajEUiVyImCbVJOuhirkglZoux3Ywq8QeYDCIRi8lyW7e0yuN5P660veIM78dzf+e87znnvSJ/W+J1ORcQd4De1Yg2AWUzpSFxX4vwFk4GIjrAkpbXVn7FFLdvtWMN3/vipNoWEtuOmi+tGEabqEj0RrFbvvvXKlGuylng3YghoKZRLvPoWf86ChaVCGD9r1GJWFTymDPiEdaF6MNmQ63TRhxDR/mxADmZRte/aFsUCtwRaBkxBk9kSokdTh17fJZHJtE/xye9vq2YR1PG0U0xTAreRsHWLk2/j2dSUQZpa/GMyelKtxifVlFinMESde4aXNL6JjlXZBb8JFV4B0DJ1J7d3GVLw0AxlKUH7cnPuAo3x6FpjjflYMSMGvSlksCiuTBBv6Yx9sd9fDlUYFgNg603oGvfUKxuxIwJay06r/s+CCo73XNQHIhozWEm1SFQdzUTHwXZETcAqngBUGUeAPX7uwj+EeVb+cd+AEQMFHt0m78mAAAAAElFTkSuQmCC",
        "book": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAD3RSTlNVAKoKyIHmNqX0YUoksa3gcJvLAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAdElEQVQoz2MQxAIYQERpkxIMaMRABY3+I4GfG8GCwv7Igv+TwYKiKGL/v4MFLf9/WcAAAyz/P4AF60E6YEAIKsj//yE2QcVRwQESdEUkBjW4IAogXRBLYuDHnhguYgpiTTZYExjWpIg10QpaYEne2DMCBgAAN3EDcoCyVTIAAAAASUVORK5CYII=",
        "book-open": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVatphArbHMf4LJ68SU59Oz2EAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAwUlEQVQoz2NgoBCwesz///9njjkDQ/ExEKslAChY9h8MfrqGzIew0oGC5yHM/9/yoYw/DAy8/zHABQaW/5+AhrAWA9V9swKx9P87MDD9/wi2L/r//61ghvx/Bbggw///DKOCAy7I/f8zqqD9/w0MzP+/GQoKyi0HCVY9FBQUzv9vwMAFTRfN//9bQNPKAgYGf/S08AVoBst8VLGfDiCTF29SUlLqB/F/ABnaVogEyQ405UsBejLlBSUsDOD/hYFKAADyxf3SMPwtTQAAAABJRU5ErkJggg==",
        "library": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKsK3/dJHz6dj3MrwGr/aqb+AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAxUlEQVQoz7XSOwrCQBSF4UssjAriDnQJKbQXBNuUVpJGsIxV6uxAl+AOUrsswaTwwTGjzJ2TjJaZauar/oEj0snp7X/gvMx9THHycYrZX9ytZbg9tDC+yRHnFgI1LhkvucEFnoQjbAwGeBAGuBoc4+VjH2XkocSY+Fjo5whTbSJ0TYSuidA1EbomQtfEqE2M2sSoTYzaxKhNjNrEqE0NtE0NtE0NtE31bAaoJCnl01TZgYXJSoq7eZibnWIWSfjdXhZ1M/g3X2G7zul6NugAAAAASUVORK5CYII=",
        "graduation-cap": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAB2wY9FitnSqM3OnKQ377nPrqAAAACXBIWXMAAC4jAAAuIwF4pT92AAABG0lEQVQoz2NgGBSAWb3IAF2MY8r//+4NqGK8+f+B4NsFFLHz/8HgTyBCTGg9UGCRFpD4pQgTs9sP5B4VYLgDpH5Phoh1+gM5uSDWNSDjSwWIJQ5nMTC0g+QLGRgYzyP0MDBYAkX/CDCwIpsOsfMBA/v//4rIrhP6/38BAxOqT5hf//9/gIHZH9knYJ8lMDB0g9wMFeUF+QIkyIjwiSjIt/4gQQbGGJBPHsN8Gw8WZGAA6fkyGeTG//8ZkAVhAEkQourLDBRBcEgBzUUVZBA94qPIwIgkuP7/BIg7Of//YjD5rwBmz4fGA9CdPxl4iyAKrIF2ZKoGTQPathkRv/thDvqNFDZmMMFk5FBsB6v9XYGWQuLKy582DIoEDACj0t+rWDBXXAAAAABJRU5ErkJggg==",
        "school": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlQKPBSf8dF44IzCK2aXT2jKAAAACXBIWXMAAC4jAAAuIwF4pT92AAABJ0lEQVQoz6XSPUsDQRAG4NF4khAE/0FKxcYtbKwULFLmKkkpiG3S2EjEiGitYCFI/oCNSWdpGVIEY29tHxUjMfD67ubudrwTEZximX3gdj44kd8ieK6FactdAY0wa8CB+YYrcHGrbZlwc83jxNsSrw3jnjiK7ZGXdxYJ7pj0p1aMjFpn2nFYYTYQWdsSWWD6lqDINrAnkmDxkBi0gXFI7HaiSsR52+aOzcTjBj7O8ZrCCo7zfO4PmPl8XRe6nNpcO27JEMebbrZS3Pyua35oJy7DoRvTIvY5bjPCqCQwGkgBONX4BFzIDD5Fo9xjkfgi+k1ZVRivTmOyOo1+dQr97Ar9lhQy9dnPWMDQaMyVONEsMsHlPaRtwsmqaTyz/2urqWnUM/LP+AKsDF2KWm4kVgAAAABJRU5ErkJggg==",
        "briefcase": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVarLiF8HFy3ibUh9uZ/YKg+mAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAvklEQVQoz2NgwAO6Hikp6a1AFUv5DwZuKIL+EMEvyGIc/6GgAUmQ6//PQEFB0fn/FyAJ8v3/CqLi/z9AEmT6/xFEyf9XgAqwHf6PAmwSgILF/9GAOVDwPrrgXwYG7v8YYAMDz/9PCcgWsen/PwDhI9sOIkYFqSvI8v8PquD5/w4MrP//X1LS/P9ZCQjs/09S0v3/P4CBfT56vP0sYGDYjy74G5Ti7FHFPoNTHvtGQcElwEQHTHZegoLSBQw0AQCfUCUuxWNKygAAAABJRU5ErkJggg==",
        "building": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar4HD5KkeHHdQ2htTJ2OCf8AAAACXBIWXMAAC4jAAAuIwF4pT92AAAA+klEQVQoz2NgwAG4xZXgoHADVDDjPxJog4jx2SMLfn4AFuT8jwImgAX9//8ShIP1/7+ABfP/X0BYyvv/G5iW/6+AEGT6/xEmyDK5gCGjjYHd0gFJkP3/V4b+Hwzx/wsICWLVjtUi7IJuGxhYAxi4U5AFWe27Geq/M+z4HIAkyAP0h/1noN8OIAly/TdhmP+Twfn/AmQz1wQwuJcwsJ5iIM9J2LRjtQirk7A6Hqs3SXASQyQwRXyeiirICkkIASiCnLDUgSzIDBE0QBHk//+BAUzABEHJBi4ISzagBCb//6MgmIAlMKxJEWuixZq8QRlBt+OSEpiAZwQMAACu+xihgAJv+QAAAABJRU5ErkJggg==",
        "building-2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaoNmPU60h5JvN97YIA9KpxUAAAACXBIWXMAAC4jAAAuIwF4pT92AAABAUlEQVQoz2NgoAJoqf8PBt89EGKM8f+h4KsAXLD1PxxEwAX9EYJf4IL1/y9AGLz/v8MF///HZKEISjZgEfz/PQEuyKYEBAkgwf+RcMFWiHtA5G8DmOB8EPcnkKX1H+wUjolAQWuQ4GaQ9Pn/DgwMbCB/MzBPFBSUNAAJyv9XYIBoRHIcSJB5PxZB3v//FwGZLMCA+uoAE2T5/wfEzAep/wYTZPr/EacgqnaoIKpF+AXNkjEFTf7/d0YXBPnhtwG67SAnodtu//97/f/PGI4vYMdwPJCJYGEX5Pv/yQBZkFn//wMGzv8YYAIDw3p0sV9An7WjC1aAAuFUPLLQ1zUUZwEAL3peO3m/ei8AAAAASUVORK5CYII=",
        "home": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA2PYJIcE6fxLqVaRmnZZt6beEAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA6UlEQVQoz2NgwAeYz70xwBBc+f//LHQx9v9AUICmeT9I8DeqAa3//6sX/f8fgSzGIv//ZwLb/P8fHZAEM///F2FgcPz/fxpCjEv//9cGBgaO+P+fDsAF6///vwyi+f7//w4Ts4azz///vxnCAulagGIOA6r5EBuB7pZHcgnQbR8NIB6MQPEFyLOMKL4D+lcASDH9/4zsOfv/CkCS//8HZEEIF0Km6v///ykMVZDtPxgkoAiyQgQDUASZIIIKKIJoxNAWZPz/B5l/HhzIvP/RwAVQXOmjin0Cx+IiVEEtSLReRBaTdWCgFAAAd50Mu0z+/98AAAAASUVORK5CYII=",
        "castle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar0FoDkxI/QbUoJOrdVqWsAAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA/ElEQVQoz2NgoBxsy2bgMHdgKW4AsWAg/xvD/f8NHP//glgw8P8/g/x/Bab/H0EshKBS/f8ktf/flVAEEYAsQUHBKEHBpYKCKIKYLExBkD9QBIF+YwD5A0UQ6DcGVH9A/AYUBPlDCQrAflNg4PyPASYwsGEKJjCwYwoWAM38ISgaKAgFQFY/2KKPqNEgT0jQdbJlCLogo/3//58F0ATlQdZ+RBVksQcJfnZAEWT9/3mJl/3/ABRBzv+/GBjWAz2ILMj8/wsDg/9/AxRB/v8foARuQdb/nw4gC/K8B1rHjRlKGxgY3qOL/QOa4YkuOAUoyBNujyz0ufQApXkAAO/sOTBUS3dnAAAAAElFTkSuQmCC",
        "church": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlX00ToNl4HmSQUivGgxMumqAAAACXBIWXMAAC4jAAAuIwF4pT92AAABJklEQVQoz6XSMUvDQBQH8FewtTSlOLn6EQTB+VzcCgYU16aDONrJwaXdRdxdUnAQt2zdioMfws1+g9KeWjOEv+8lbfJyLTr4huPyy7s73rsj+jWebtatC+y61jwBPl4cfATHQdnqnMe5A221Pd5xBCSBwlfgm2gKtAtrGMQ+UTWEHeZ4KilVXxYc5viORUT9BXl9JDkaTHiwRC3YHIHSkIbH020D2B5jtMQzxo5U9Ml4nNklNOJarBVCL0fMh9K95BQHpbU1uBUauS0+98feahwb7lUF8+w7jLM/+9gp8PlhA65q+xsvztexm9ZSxhrXFQcOVqSWnoNXcsVfDnZwtJV2SSNPi9lmrGMWaOTHMpDWuTGUS3ciyd5ROeQ9eXdGk32L6J/xA2PvTfKwHHVnAAAAAElFTkSuQmCC",
        "store": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1TswSv2YxqY2EALdIad4SQ/AAAACXBIWXMAAC4jAAAuIwF4pT92AAABMklEQVQoz7WSrU4DQRSFL7DLltDSEoJFIDEFgZ4qDE1agiUBgcJ0NYb1NX0AEhIESCoQFQgECILpGwBvAB0oYRNyuDszOzsTQhCEk+zO5tv7c+7NEP2k8GneaKlt4QmsPnI2A0c9A+suHGlWEjhfNjqETBScwNiWDztoqI8jfBZGHvCusvOfSoFOC5xsG2IScqliZYGaC7ltQlFugqzBmObc3rr/I8/IJbvc6v6KbQ6yoj2qIL2+w2s7EjIOWzgutzCkEnAggP0LIN0A5BmQeHvTeuHCN3ym/EiOB8ejqVcshyvA4hZwWhFmzfVssO4O0e0gG3pkYM0d6Dd42QHGmz6c1W76Hgw0bHhwWsM9D1bxTOr1n3AX6wXcxpuCU/46VxWMfBh/u7PFrZ1cKNhan/6sL3UbL7wJ5ZQeAAAAAElFTkSuQmCC",
        "shopping-cart": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlYokULoEWjRfr32nU6T/7KzAAAACXBIWXMAAC4jAAAuIwF4pT92AAABNUlEQVQoz3WSPU7DQBCFDSYEiEBCokgXCVEjV4giUhAXgIrWiIjavoGRKGiQyA3MBZBzA+cGTpE+LjgBP4mcHx6ZXcY7sc1rRvrk9bx5M5ZVqffRQ4kdAJlfhFsALoqwlgC3pffnz5iWOzUwPxQ6uia4gXV9EdwvQNCntSIkM3XgWGisHYbqAesKr1RakIPGSKlEGArowaHiomdYHQtVAwzE2MhU3cangTtY/s35IVObqbqnJ+MkflTdxNxA/peNiYEd7prAJOehr2G4lkdaAblpJNiEc3Bxx8GdOtwxqFrdLr7LUKwuS+WVsJYM29ISdx9LyDcU4qlF6+qge5Znm8B/oT256DdyIzGaHv0rwCzKLasxHfK7Ui83D7UEe3WrC57TjqHP4ga4N3t9e9RLP7n0rX/0C2iOCkSJugvsAAAAAElFTkSuQmCC",
        "shopping-bag": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaoS7vcqmWUJvNZLfUPMpuEvAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCElEQVQoz2NgwAXYLilBgW4CXLD+Pxx8h4mx/0cCBVDBfmTBH1AT4//vEISC7v9fIabOhjEgCnZCrfmBcEg/xCrG//9DXODA9f9/AaAgy3804AAUZEUXDAAK8qMLfgALfjZGAvZQwQ/I4cCPEMyZABLgPIYsyBcPdvLsrw+QBNn//wEJngcGB7LgD4h3kAV5//8CCa7/34AkyAb2HNDDCci2r/8fwcDZClKPJJj6/7/Xkv//w1AEOSA+FEARZBABifmg+oiBueT/f3cDNEGgT4+h+x1rgAyYIOv/n8iC88FRzPX/kyAS0P+/ACjIix7vF0BRuB9V7Dc4Yq1QBRdDzH6rhATu4cotAK0yMSBBFLSOAAAAAElFTkSuQmCC",
        "wallet": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXzJdWeFGgFQpC95340h9qZAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAyUlEQVQoz2NgoBSwpP5HgGsFEEHl/8ggEqLQHkXwB1iQEUXs/zewIPP/HxPg5jP9/wim+f9/Z8Ai+FEJDrT//ymACKKC39gE/zdgEwwAC/4TRALy/z+ABT8ge5qf2oJMskDbv6MJ5oOc9HUCiiAH3PVIgpMhggkogv7/rzAw6P8XQBFc//8ApmD9/39KSvJogqwQMzegCLJABBegunMtLJSRBdm1yQi6n5iCrMiJASbIhh5xBpgJ7D/Iq+hJEex2tET7//MpinMBAPujJzyZITlPAAAAAElFTkSuQmCC",
        "credit-card": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlWHKZ9hbt7KBEQPv2ae3NQHAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAmklEQVQoz2NgGGDgHiiIBERLQGKL/6MBK6CgPbrgZwYGlv8YwIGB/f+PJCUkoNb/v4CB9f83VHvz/wcwMP7/hCqo/18Al+BnJRRgDxTkxbT9AgMHpmADAyem4ASgmT8FUcB83LbjEDwsKLoBQ3D+//9fMASBNv7GEAQGaQ+GILeS9gHibMcQxBrIWKMDa8RhjWLsiQFrshlIAAAd7vFSu0VmlQAAAABJRU5ErkJggg==",
        "coins": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqfZZCkeSb90f5zN/yb0flcP/AAAACXBIWXMAAC4jAAAuIwF4pT92AAABpElEQVQoz4WTsS8DcRTHn7hr1TVNB3RTEgZB2kUklh4DYiqJTUI6YEMIYyWk6zUmYSBhEUMbu2iEuf4DdkPTa7QNqa/37tq7Xhe/4fd++dz7/d77fn+/I/pnaIcDr3oHWzAADGc9TBUGTHhgGvboa2PdgBmZ3gbKbfABeOEwAxRcWMKohMA7xtwyQFzNNbJ00ba/i9e9wAafbTq9zuFHYJjIQLIFr3BNak7gjltpHR9ECYFpPsOB4Sa0Jns84a0jcznDZ440YRS7wh6BZA8qNlRiyIvqGDfuQ12nM07iRdOeXz0Q4yw1IhVrtsByXtqr6va2Uw5LMOMcFoETnbQoTBFUxBdpOgVywOQgT7KbtRZU457o3Dbe2qaxKwk0iJSUBT8l0c+elbgn9pfv4rvfUuPjQ4rArawvV7MtdyvkT6HquVnJpCDMLClTDgxKkmKwnpBrpGppTWCI3TtuQXaFK4fY+KjrLq/v+NORzk/EuTH2q2E1siIK3Eq44TAPjLc1FQUy+3sxS5UzZptvsObp/9li9aQHBsSf+kHHa1fWNrfy//0mf+vn7dH43MW9AAAAAElFTkSuQmCC",
        "dollar-sign": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar0CkfL5Zc3pdyEZRiPK5SuAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA2UlEQVQoz2NgoBIIL8UiWP8di+D//+girqeU/v9XUlJaiiTGuP8/BHx+gBA8/x8GAuBivHCx3w5wwcf/PzcK/v8vKCgYgqzbEtP2/P8XMAXt/z/AJuiAKbgf5BJ0wf7/KZiC8/9/C8EQ5II63boTSZAlH+ajJUiiXjDBbw5IojM2Q0UXYASya/7/n5gh7/b/B6Yg6//fmIIs/z9jCvJhE+T9/w1TcPL/P3A+JzAiQNEhYf/fDimU4OACUiDDwB/kOILFsABC8AUwwYCSzZoAwgkMV1LEmmjJAgApr7VKjI8utQAAAABJRU5ErkJggg==",
        "euro": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar1uwlFmzMb0duNEXKmX1VTAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA40lEQVQoz2NgoCm4kdaJLsRx+v///9sTUMX8/4PAL2RR1vr/EPA9ACF4Bci3clkMJFfCxXjX///vGMDAmvT//x+4IMv//9vAjC4kwff/v1yAmF3sCRPjtP/viuFsnv+/J6AJsSYK//8uCAaScMHo/3DwGe72fITg/wKY4GQkwQcwQbYi+/9OSmCgh2SV/f8AzJDEIgjX/gBJEG7RPyRBuJO+IwnCHW+GzZsT0ALk8wQMJ/Ha/1+K6VBsgczABIuObqToYAVGnCIw4kSQIw5rFGNPDLBk86UBM4HtacBMir00TOgASx21gFqsbmAAAAAASUVORK5CYII=",
        "bitcoin": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAIOLR9ZS9pUhnEjSAWXK7ducXAAAACXBIWXMAAC4jAAAuIwF4pT92AAABI0lEQVQoz2NgIBlsnYApxuj/k4FjFpog7//vDPM/oYpdNv7/hyH//wZkMS7///+/pPr/F0Ax8T8ENKBoPw8R/LYARf97iKgWitL3/wt7ioBKUQTj/z9gYBD7j2q/PdiS/P8ByIIQ5/T/N0BxE9g38v8VkAQ5IFbsR1HJ8/8rxLoCJEH2/9+7GBg4//+/gCTIDHS4Wqj9/8/IlvNDPe+NLLgfIvYFJUTu/zc3AQr+Q/PlAQbZ+v+fUEIpH2Qth/9/lNjTB/vyPIozuf5/wfQQB8SBqIJ8wAgGgvn/ExBik4zAjuHSB4U0Ulx+SZ0teOn/FwGMCP4PTBDIToeCBCwR/BUtggOb/3/KQUk1QLdcYPr/Gy0hsqsyMP13wEy1vC4TGKgEAGkUsXWUjJ8nAAAAAElFTkSuQmCC",
        "banknote": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqFMN5tE/v330Bt5XHB7O99+XAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAmUlEQVQoz2NgGCqAq33+fyTws2IBUPDpfzQQCxSsRxf8zsDA9B8DJDBw/P9ogGwFs/z/BgbG/39QLT7/XwAo+AnCMUuG0PpIgob//wujCzLv////twGaICPIWgFkQRUnBvv/X+P/fwaxYIL+Xxjy/wew/v8GYuEVxKodq0W4nITV8ejexBIgWIMOayBjjQ6Gq9giDmsUDw0AAPMV6nMAiyQGAAAAAElFTkSuQmCC",
        "piggy-bank": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1Xi9xvHb0uQCj9+oCfQqCleAAAACXBIWXMAAC4jAAAuIwF4pT92AAABSklEQVQoz7WSIU/DUBSFL0tKYbCGFzQZ9AfAJK5qClEIBEdAMN3xAwhLGJZNgUCwhAnkgsNhUcxhCRpD2xQxyOG+vvb1bSQouKa9X3t77nmnRH9Y94frP9gWEE0yywNggttHIRYxDvd8CZCYcF4xDA1YriqWELCcwylWvXRdt0UeRik5HtATouyFNqIeX2zULR+NbGYGaKajYQXRZv6laxwo2EeYCZ7TPkY8P4vPDmoK3sSDaYDtlwAPXQU7GPIi8QuVpeEHBXfQtFXXLuDcM9FRgAUiJzBscK1JSFY13W0csqFuwdS4fFbTzM4V+vjQcDtdiauCuJV799LlVTYb2jquerngF9lCLA3Ix7tOg29PWKHOJ68XKTGUiYRkZPQLvJiEkfCwgkQY0EkDflMp6wpk68g/ovBGu9w26BQwj4Ze3VXO7c49o/+qb1I72MWR1yFpAAAAAElFTkSuQmCC",
        "infinity": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAg/RgoQuW6EIyTCDibtUL33GjAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAuElEQVQoz2NgGDGAQ8RxKYQVJeLYAGExn////5MoiBWo////HwMQi9X/PxB8X8DAwFUPYn0JAAqy/AeDvwwM9yEsB6Cg/f9PyWZANQKMQL3JZvr/PwMFz/9/DTTt//+P+WCT9/3/A7T6/6cNQKkmkEYNIINb/38DA+P/byDrOIEGfJ8AYuX/FwDa8xnssEn//2uCGfZAm7AKYtWO1SKEk+T//4c5CcXx32GOx+pNrAGCNeiwB/JIAABmOaB1BBp9HwAAAABJRU5ErkJggg==",
        "atom": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9OWOL9VuXkchD7ahmHmq6IFcAAAACXBIWXMAAC4jAAAuIwF4pT92AAABL0lEQVQoz6VSu0oDURAd47qLiKCgYLdpLKyunVoltoL4+IFsn8KAHyBiZ2PQX7Cw0yqtnxAL/yPkxlXRkOOZWQWRscoUw7mHO/eeMzMiU8f+0Xqvq2C+fbz6XHGzYJQdkaylaNPIhkLEIg0GRsolqCKGb9AkuYh4eduuzr29u4AnknN4Z77JgeEOwRUOmWfwwZwpyc/kHkvMNSMHWj0xsm7lLyZr3Dc5B1a+gFeRPmv5wljkBA8kU3zqxRWRc736iEK9Ad0BItUlARM9qfoWtoANRdfAKUqzeYZlDJtysS1JTvhmZI1i1miMVnYJ60amRB06obOMsKh6F1RKI4aRSivFIaP8X+5+5EryxP+xmZtNtyFu69wmu+NwB+eO2F2Gn7Upf6+Nu2D+KrpLO018AcXBQYyY0agmAAAAAElFTkSuQmCC",
        "flask-conical": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlUJgPApaJYU49TEPU7HTYzpAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCUlEQVQoz2NgwA1MZFYLCu466Iwi2P8fDH6gCJ6HCP5BEayHCH5HEWTr/39I5/+PBFSb9P8LMP7/xDCYBOtBgt/RBM//d2BB8yUD0///CWz//yugCFr//8jAIP9/MZqR3xgY8lENZV7/v4GBgeP/VwMkQZb/XycwMHDG/3dAEpz6/wuI8v8fiRIbYCuskOMD6JgCEM0OdBhckPs/HGxA8jgcILy/HyH4G8mPCADzqRXIjxCA8CnYjxAA9ynQIw0wQQ6w1+B+hCuA+NQU4kcI8P8fDKbvIwej1f+/YPr9fwGEIM//f1AbvyjBgT/UJdz/UQDE97yoghcg5jxFFouDOa5CEA7aJ+DKKwDQUt320cfPbgAAAABJRU5ErkJggg==",
        "microscope": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVauPv9US8yhK5Jx4OmpOZ/6nAAAACXBIWXMAAC4jAAAuIwF4pT92AAABIklEQVQoz2NgwA04jZT2YQju////fxi6QqDY/99ogswgwV9ogkz/Pwv+/48h+JGBOEF7kJn/3VDEeMFi/z+jCDJCBD9hE/xlMwFFEKiIDyj8fQeaINgD/7ehCkLM+NqAJvjl9fr//yvQBD8xcMb//5UAFeT4/6uBIen/HwYG7v//HWBK68Hm/QT77SdM8D1YEKSG5f9XmCA32OIEsEn/4fZPqf//9QCYpf//AEyQBegbiAp5hE3sQO0Qj/f/D0CKpK8QB+b/L4D79KLgNAYMQThA0o4AcItmQQL5uwGyk9ZDBP//RXY8kiDCm0jakQKEASkQHNDFGOGBfFEQCh5vAYZrjSw8GSIDA2hYoIACSKihApBNbEZKUBAV6gQklROw5xUA/Xj/Zi0wxHYAAAAASUVORK5CYII=",
        "brain": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAS+GQDcAuIG/xrl2fgNQvqqLKAAAACXBIWXMAAC4jAAAuIwF4pT92AAABqElEQVQoz3VTPUsDQRCdmDPxI0gIWooGBCu5wNkIgqd2NuovuCuDTYKtH6QSwcKAP+AsxDbptDNgYSnaWJrOOtETLxqfM3OXSywyxczuY+/Nm7d7RMPjaPWEqHj/MohtAXg45HTVx9Im79uayjE4ijh2YvAO/qkDTd8xWMMlTUBTp4dtAmVKAS6lgeV+G5sIIDLiVvvMnw3BBC8XI0agEoJjvFRWJqsFbgimvI5QEyXhp3hGBanoOihwnUJLWRQkmkOT8zg+BsFtVBXUk4bqkpNV/VwEiZqoNEM3Glx0TKJM6EkJqHN5BbpcJoFPLg7eOc+Ib7u8WIOv2usiVqOgR12ezFcJGlX9ssLMX9rNBxztcc59M2p22nKBlFXWa2gwW5cGJ2IZBSZu/wdNbmx4qj0GMwhsEdae7oPrpsreYCn5HpjjzYI470FpFeQ7lFsQswQMrWMwtLyEIN+zLuepH0Qj0UzRPPMKJsUS4xH4scWOgoKGCf/sWfxYunXQtim6QIlfU0sremAJT3Zvx5KDbO/Z7fHuwjZWuFz33/eB9cRUxqx1M/xf+QOaNjMKGGWWIwAAAABJRU5ErkJggg==",
        "dna": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAkvgbDjbh1KgDcmDtxUZEcgz6AAAACXBIWXMAAC4jAAAuIwF4pT92AAABHklEQVQoz2NgIACYBQ0wBd3/X8AUrP+vgCHG+P+/AIag0///nRiC8v///5iAbrf+f0ylXP+/5f//gSbI8/+X2f//AaiC8f9/M+ejC+7//2mDrSKm5coYLur///8f0A2XBHWRQuDRN/0SsLeQ/cX8xM4hKgBNEAhY9bWX/f//HTkAOV0M/4NACZQfLVF2Rv8/BChC/M+85j8CKEI0MwshiZ2CiHHCxD6dSW/cCo8ZEBB2QQ5K5vr//7M2fQpAj5n/AqxLWR77GaAJAg35lK+HpB0SAu//Y4Q6A4PR//8f0YSELnPr//+NKsb6/5vB/v9f0QX/J6//fwAj1IHRuwBNcAbIl+jpkLMf03KwUhXikiHT/++YiZgXHjOE8gAqAAAE96gl8rggngAAAABJRU5ErkJggg==",
        "activity": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAjggWJvfnddVCYMa7rZ8zWl+XAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA5ElEQVQoz4WTQQ7BUBCGp61EGxtW7HQllr2BLsTWyroJ9rWzxA3cpG7gAhJHcAQRWoni9/psat7gJV30S9r5/pl5RN9PpRmasIOJCRe4mnCPu8HsCKnPoQdgzaGlYJ1DV8Elh0OMcOEwwQ43Dg+Y42Ea9Q0nDxnF3MnCk47cyVVVEu7Uw1k/H3Xa2FCt7ORsVRrMqKqdnFaEPNCxkfnagGgA3QUNp+q9cLLjN1Sfp6tApyr+oU4elPMX1U7+Xy85gZhV7IrYP7HT8kzE6YlzFjdC3B1xy8R9lDe3i7FwGxrhj7vyAqDym/YmP28WAAAAAElFTkSuQmCC",
        "target": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAEHRSTlP/AA0bavLYls6mVL17bj0qatS0KQAAAAlwSFlzAAAuIwAALiMBeKU/dgAAAXBJREFUKM+Fk7FPwkAUxr8orUWMybUExIjYxEEXsZMODuCoSxONg1MdHE1omIwL6GwiLK6a6ObAYOKqYXOCxTiq/4H8BX5HW6DpJb7ltb+77713795BKAyht57Ob9+dONzxQNO7k3ALodXHsOhGUKtG0Lzh78vewwVd2g7hNqPtyh2rjHwZQLMRqoTIujDsISwAV8LaPz16dqSoNYQ9ZGyrJtOkHbODlISWyziPQfJjsQbNIczTFaOS+tziE25ScAdcD8qfwKyoYJrwFSdcPpTJKxTlMEfooZoHvsXGj1gG/Cx0AQuwZYR1oC21JuBgERl+N00eRrdzXO3gHkuYoe8XZO5WkTtqeEOeix5+V2A0MFViwAp8FFiGC/sLzQXMm9BYXksNlfLJRH6USFlSrPheWHzymMaoISnZkN6oIWHrzgblj6B1B4kml4ImK6+DguTFqa9YOQyMkxwb9YBJVWIUx0Or1WPj3ZDM6P7/EOL2B0osbL9/4wmaAAAAAElFTkSuQmCC",
        "crosshair": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMADsbXaRrl8Z57rUwgjlRXQ2LTAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCklEQVQoz4WTvQ4BQRDH94IEEbngBfSEUocnICoqD3DFVeqTiF6jxRvo1OIRvACt1teFRP5mb29ztzGYYjbzu52PnZkT4oekTpPGomuyQRMkl3mc9RHKNGJJT0O/pZm1JrMK7Ol42iHsUbS2AESJIpfDi7XAi6CMc1ZXs0BFKCh2wCqAHfU1gOR1Dcr2VBz3LnUBvnxCGv5WmhtH6pyHMR1D5aClgxvpJepxmMCDdBOtOEziQnkAOw4toCvyOJsNq+EoMniZ8IAZVUTiaLKR1piykdw1dKVV5yHrziZiS2KLZ5/JN+SjdaNvTTbHUVTjYAfHj5hdBhrr59rwC8auYrS0/vTfevM/gilvYRvzLKTqk74AAAAASUVORK5CYII=",
        "swords": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAD3RSTlP7AFdS51wfA8k8k6V1YQs6wWDqAAAACXBIWXMAAC4jAAAuIwF4pT92AAABbklEQVQoz5WSv0oDQRDG4/mHKMJlPbmYFEbfIPcIB4LlYWOdgxTBLtgoKCaNbbQRgoWx8RXESqwsLS0tfIELHBiI8jkzu3ubIk22mNv97Xe7881sSc0ZpQVgkKD8ZJcnPeQRwW2AJzJIAMQEG/TFqoZ7PB9bmB0x2/IdHF/68LQw+2wIrOCHV/si9NQVlgju4E8vVYu3vtAnWOepSB9oh7YfCYYJ3R34FM5kN0/ZUdNKq3csXBabopKgzI3svclpSgh1bgydtCZCXaVCWh14Remc9Dx19XSnzhTZSb9TV3krPU7WDbx4KaQrmBr4Yc1zjX8NfNWFkIBnA2+searNtOscbYq0BRwq5whvLE0w6Rawzu2Urol1DenWLNL9td6HoolVG+iRh6GSHtF0hHg3QX7qoyw9qvBPwUEUcI58hG6xPj70KUc+qa+7OZGi3L9TGJhuUsq39inWgDW5naQzkISSZ2fDPeLR9YJvfs74B6K2+Ff5hx13AAAAAElFTkSuQmCC",
        "sword": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FdUWwQeoz7Y6MbygComtVZYAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA3UlEQVQoz2NgoCZIn/j/lwGaGPP5////L0ATNASK/f+AplAei6Di/4+u/GiCTPL/hRji/wugK1Rg8P8/AUMhkChAtfqjA5D4k4BFoTAWhUACxY0iEIJ2CtlMsShs/JmMaWL9/4WYJt4HBqIQxEcIEP4fFDzgMEIA1vr/fx6gKWRgiPz/Xw5NIVDp/v9/0BWC7PiPrhBoB9h+ZNABdLX0///LkMV4/28Exuz8/z8DkAR5wFqBbkVOQ9xgO1jrPyJHGNv6/79BplSgWPTw//8GjDTJtx6LIEP2WaomfAYACe6MWsuMkqAAAAAASUVORK5CYII=",
        "axe": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMApwMf4L7cWn1Dle8TLDmlOWurAAAACXBIWXMAAC4jAAAuIwF4pT92AAABH0lEQVQoz63SO07DQBAG4CFAYggJ0R4Am5YGF4gaKQdIFApEZYkLGAo6JLgB4QaIiiJlelKEFqXJHVLGUh4gFz87u35l3GaKlfX78+yO1kRbqulwUMpqwMqX4TOAdhkCC78EHyRtAOuKK+g+cE+ngtaxJpJ0D5FHkh4CytJJHh6FWFkK3GTpBdAzFIgnhZC7njF9T7LdDkxXeuvk4SXwZSjRK14yGOkGd/wc6DHSjopf2IFHGfS4bZ8HXuaQF7S45Z+FIcNQh1fkAN10a8WLi3kjQOwXYXSO3wDJ1ylUxzxO3N+AXpXDawPHydbKXN6tPY9rz8gzzj6fbHaQwUI5WKYwrx19ZRKy/JGQmnwOAXl3SEj0rcOP0p/5ODyhrdY/ITrMtHJl1SIAAAAASUVORK5CYII=",
        "wand": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FfkxRmQTHBAIAugn/H0LcNxAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA1klEQVQoz2NgIABY0wIwBVn+O2AKMv4XwBTk//+BGEGOk2DtcxqQBfs/KgAtYpL/gSx4/78Q0EmK//8iC078/3EBA5f8f0lkQSb5/wUM7P8/KqDYpPh5AwO3vRCq9VzVQGL7AiRfO/4XCWBgNy6AssCA7f///wkMzP8NoCzcgli1wwGyRSBQbM6A4SQm+c8MGI5X/A8URPMm0JfiGAGi+B8z6IAKhTACGaQQPTrACtEFwQrRohiiEC0xQBSiJhuoQlSgiB4zFCtkxqIQKIipEBgzCgzUBQC5DmcJ3RsWbAAAAABJRU5ErkJggg==",
        "wand-sparkles": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAD3RSTlP7AFRXW3Mdj+o9n6nFxhG9WPhnAAAACXBIWXMAAC4jAAAuIwF4pT92AAABW0lEQVQoz3WTPU7DQBBGDbZkISGFDbIDKIVTAZ05AjeIGwqa4IKOItBSRKKgNVDSUaSgoqRCEQ2XoOAKbiIsEBrm2/Fm1w6slJ3k+WVm9see+mN4ddyeSjyd5haeUIbQLehqAflHiJgSlQcGbhHRrVKbHY6rLZhSOaYqb/ydRZ8/WaNQioQTegA8C6UliMqYE6TjMYSY1jlnNADrkYioHl8W9I7OE+K8CZWHDPvcDc25Ae7xmqcAK9oA/NIiVUOIDHuAaxDX8S2QXbr7oItcJ5uRFpWprpP1RdRwVIoo9WsYPYrI06e787WoMxpoxMA9IyveZwZaMe7MDbRil75r6Ii79LMv0Io3WOg5oFP6CXAF0OlxBPjK0O0xeqHqOWeYyMnwhJpSPS7kZHy5Z3r1XuSKSo3fAHf42UI09xOmFWvIOcOWqKtTS2SIO+kv3fk9qgZLMD4++uftaIxfVe/u+07e/aAAAAAASUVORK5CYII=",
        "paw-print": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMATr0UZNGtCCXzf+OdjjlqcZLpAAAACXBIWXMAAC4jAAAuIwF4pT92AAABgklEQVQoz32SvUsDQRDFJ8lp4tcRS7UwICjYXAoRrBRsBJEIqaxOUNIImialEGxEFBQbK4mFkEIhiCB2SaHYmcZS0P9ATGIwd+JzdvdyJhv0NXv82J158+aI/tPwXbaD7QBOWmNhG8CZBnuZ4VODQdQXUdNgD6oGvjTYhdo0HA32i5rvFNi4if7CSI5hjMpoqzEEfMQNcX+u5er9cZ7bsY60yoe43e9wO4pYkNupp4OsXf6YhVNAVTJDzI3GpnDLWhYsZEFpjUxxvAqY8RjcLI0AV/L1CxrjqVSqCFxTaOkpLl/nMCZO00Ldt2HAVYkPeOXUdzMcC6tEgcsFmU8z2zecUISt5Ftv9vGEworTUpPEhAXhLet3J+pmaGG9KMJjn48+zCGeQElN9NCENua3xP7F7JW0B8uiZtRLqeTBPWYVWcy08e3BAC8wqfpm5A5l6Acrk55DEw0OZ0Zbj40JClsqdF8JuOcXbSuX5eC39RWSu0tqG99mK6f6701Tz2o7f+sH05/xYlBmLTsAAAAASUVORK5CYII=",
        "cat": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA8uUGpG1BViDMkzCAthPUTQhZAAAACXBIWXMAAC4jAAAuIwF4pT92AAABmklEQVQoz61SPS+DURh99FurKk0sPlINIaZ2EV0Eg0VCKyQiHRglJBVi1qSJlVhM0g42gy4MFu0vMJhMROz11vdHezz3ua++b0eJZ7j33JN7zz3PuZfoD+U8X7UWu2t6ngN6tzQcnQSGFPCCqzqv4EhM4RVGQQXwUSTy5QVOMOlA7YBhz/F0mafhPPaZDOGRLiKyB8YJ7aGPyRY8ET1ocpZM0oF3HpcV98IgI8eDeOPRM724PbPBYEcu8uPb3sopSuKzZifzUPsDMOxkBFnbpCuAqsy3SFmk2xS7kvvMcuHTlC7Zd1bjyiGMO4tsj0hKfjw3+yzw2CodNUq36UCdaEGdIc8UUUUCCXFKbgmFE0rROCepoquzEZFQYVTQIZqvfNmr1iuYmi5OKRC7dkfDqbFq0WzFq+wmWI91c+SMSUpsV3V0CXyJayOu7XaLipzLmJHfw+BHp6RqzBNBP5lfpFOt2b/zSn8QyQ6HIuRc0i+qqo1fdyCdS5zx97IC30SjBq0Qk7/cpy1aX1lzXdmm37x+Ew0fpeP0H/UDUXfuP+w+myEAAAAASUVORK5CYII=",
        "dog": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAC6Ee9Sx4z0Dg67SPVWj3qzDEAAAACXBIWXMAAC4jAAAuIwF4pT92AAABwklEQVQoz61SPUhbURQ+yePVWH8IWApOaodSWiEJuIiDlOIgCMncoWnFoVMbEERwSCYXByN2KpSCm1B4oYNu6uyiLkKhkCx1laZpYlLt53fOfc+fUfAM55773fP3nXtE7iaxZGgkr7GVbOeZno+LWIjgB6CMiPQFPOdD8EDBfyJVPdtpw/qARhb4PkpF34KBY+iUEkX1aryLpdAMo6dE8gryHkdDS3lZ1ES6FfzL5gK8tdptav/Jh+MXhzQ+okzdhf83eTzCGfUkXopMLCrQu6BJz2mdoiKya+lPccgGW7RSzJwA0pavIDGA70WUZFwJaV9NvedUbf3MWnbmw85JQCeGq+wp6AXGi+Gv1ai7fszW6j5pt2sO9HbpqIxkCPWjqHX/AK/E1SzLbEmtxFN5iD8GrqLQ797HUOvSqRhYieNCrSqGe1xzNAmeuWeCF2HOgh9U+j9v1no6uShcxzRAzRIZTu63gd0WkbfBM1fZwF60ksZ7mL9RdITFd8xTdXPQGbnvrNM1wf75w+cht0Hgi61Q7AewFhH+Cmz8ygy8ec7R5KIxjONK1q/Xcy7CZm4sqLfvsG/pW7u8vP1peum93ItcAtxzC0AuDn40AAAAAElFTkSuQmCC",
        "bird": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAWb70IaYP1OWSO0gFcIKpG+WQAAAACXBIWXMAAC4jAAAuIwF4pT92AAABVUlEQVQoz62SPUvDUBSGb0OTNtEWx24pFJwEQYujCXSw0MH8AWk3RVA3JzG7SwOOLv0H7eBuNtfgH9BBXMXGj0TR1/uR3Nzo2jOdPJx7znnfE0IWFked+Nz9w5bGALbDMrwHi7VyIWdIS/AA8aPRAiYqXMcXIYaPtsIaQGRckyneFTjFPNzHrI7kSrJlB11yA69OZ63ksAlskR6iGoVe8RpzYu2FaiWdCsxooik9dUAso+NFzrGR7uK1DI0xzjT+qeEzhxriSZPLrvH6zKBvUsEbzU6koqpDHRPQltpvEbt0/R+a+ogy+Mxm8EEVIDuIxZXxlfq8h7A3GTE/20xYN4NDZq/JZO4AD4LRPgExhtSQY0e+7uMjPLwELu4cYFUep4g0lMeRkeRW9goWP+XH8XO0WbjWEPbb8BQrdbFFGVrO6X9IBiNxzcAsTM/C3HCrnWAxP/8vqZLmR5HRGGUAAAAASUVORK5CYII=",
        "fish": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAEuTykNMvekkFoWu1WcUI2FDxAAAACXBIWXMAAC4jAAAuIwF4pT92AAABTElEQVQoz62SPU7DQBCFxxIy+REoUg6QghRQWTShQoYThJzAoLQUdLQR0OMCOopwgoA4AF1EBxIHQKJCNJYclhQJPGZ212gXXCGmsLzfejxv5g3RP0SQgSO/8+ACTAzL4NRLjwzMUwsWX6+J+pgThREGFj5hsk11YO/kGRhbmHDWLmVY0T940SyU1w6d2lK4FFiHiqDSb6gaWs30DDjkY/sR83ugx7CGD+oiBjbTW6yFicjQsCm6Uy55QBfAlaTP+EIEBECDqhnWWTveRGWHqIJPzmxKrxUoaX1gruXJvQYxHpb5wvzoaJXP/MEIOy2825JRzuetHxDQ0E9PlE73C+2PdSFXkiok1crEF23O3DYFjmQgG85ASkdnh3zsDdnaUZhs7LDGVWM4xhmLaQm5a7FeBjrnHpxlMNH118YsU8mCFXDor+3N76X9c3wBFGNHSM5I3N4AAAAASUVORK5CYII=",
        "rabbit": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMATabmkhV23l/LtAY28yRYhcbNAAAACXBIWXMAAC4jAAAuIwF4pT92AAABe0lEQVQoz52Sv0sDMRTHY22lvygFHVQQi7gIgtygQ5dzEXRQi7PQbg6idXMQvKV7nV3q5uBwddJRBRf/BYd2c7ZXr3Y4vn6TtL20FQTfcEk+9833vZdEiD8jVtkujMFpwDI1O/mSSIPxFMIFoNtMSHgVChtcXhbhl/E1gFGp6VRxk8TnACbgHwA2chEDTnLXGsVDMImWiBDemXCKIikNVgwoaj0pTPghpe4IzDiURs9toC1GpCLtDvU5rzXMeKHPazkr5ugWyFUVPr+pEzY4I1N0dcMdVbcO73qLB2rxaGha1qyl/G2PLZTkoW1UaKBzEpaxKeLwChlgvXcfFjPlaOyzv6A5qG2RMIJvUTR708o2R3kx96+s73nWYaIJIOtyFCkHq7FdWUhTzruqNP4NjiTzlTGD7yLT6HVxTBiXizonLzVO8kunKt2bshHKoFXvF3FYYxMyXLybpek693EWwgdgr65g+JCkWT8sc38/PEPq/ALF421jbPu/4wdQJx2hAbVhwgAAAABJRU5ErkJggg==",
        "turtle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaq8/NEUluXyeTYoSGZ1BsdrAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCElEQVQoz2NgGEqATSjCI3gNqhiPyn8QCERRV/IfAqKRBG9Cxf5/KYCLcfv//x+1je2cyf//3+GCGf///7gApJOBagVggvFAzueHguLzgbSXoGwCSIzr//9+qJlTQMTXDUDBzP+f2P3BYp8PgilfoOD6/9OAGAQCwCb9/5EAMnIBEDcp2f/3YTjy/7OyP9A2nv9fEhj/fznAwPr/EwPz/19AXQUMfP8/g/kMIBkQByTI9f8rUOdnJSWl+f+blP//BGtn/o8OgBZxYAgCnYShEuR4pv/fBf//FwQCYTAL7E2m/x8Z/v9nQGFhF2QHmfMTlQV0PCgoUFmQ4PRGYzGk9/+fvAGNNUQAAHbT9/g65aL+AAAAAElFTkSuQmCC",
        "bug-play": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAV/kVQpHJ56vbbim9hKDTP2DoAAAACXBIWXMAAC4jAAAuIwF4pT92AAABfklEQVQoz52Su0sDQRDG55Iz8Rlz+Qdi8NFYXBCClRDsrBTFOmJpE7GxTMoDLe0sLqWNgmAfsRIsIqSz0U6w0ZyPcBr5nNm9u1xAG6fY2/nt7ew33y7R33FWltF8irNRFOSTQyMGM/BOt+fubDzEoGlDhVeO789pWAjz5GZRiqpoBCmlsEU0AbSXgNsgpQReZPpNdC/5JKYYpvElKx3LykvexC7DYbwTreqab0QV1BkaLGQIQawZNrJyvIvZVgh76/CVpmUl+9pxDlULMwryDvjaEJdXs1r+CjCtZwvAUdiUK6pLG9KDH3VeA7dW/eAe0Y0gEA2eJueW1Yfye2RlCKWwMj0Oo+v5BdKJ44Qw+bhDg5IYpmLaqSrOMGxyoZsQVnCpYF6c0edTyUYngHtAV3kzxt50ixoesLPzAhdF07GGdcPFp8AW/Cq89gA0+WbGdQf97Rn0iJ4DGB40Ihdr1FhMTFICr2LBFV9/X3xaPQlKXpRjbZr70aMcMOT/8QPojhmvcE/figAAAABJRU5ErkJggg==",
        "snail": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9KuS5BN60la/IgdIZzShIONzAAAACXBIWXMAAC4jAAAuIwF4pT92AAABsElEQVQoz62SzStEYRTGT5gvM2YhlJQ7xUJZ3FlRShZSlMygZDmRhaRhMwubma2FZsV2rtibBclCUUrZjAVlN/wFutxMo+HxvO+9NMbW2ZzO777n6zlX5D/talqau5MNMOEkS4g3QqSyP3BxuW/dok+jG3h02bYBoLIiMkv/4rJraLPX5JjuVbNmeFax0sqpOr4Cw6GdVYYzBWQM3BKesYz6uJCAbaBYRozBGBy335zKlbyCEWBXzvs7Mpakf2AATjKSYNilO7owj08p6+aD4ew3LCAecSd6lZIHfQYsjjxycsf9Ah4MosLsGsfNIub3oJ9ZJuLhG3lGT9SDTXijYNapfRHAZ6sHW/iSe1DaJtTCHgxQqizuTaRCqPkIyxQ5xEZjaqCLFrxHGaSR4ha27JNVVaM2phWQE9a+DVL4Lc4QC+HNp/U00CkHm3vFICsc4d3PCkq5ij70JSuY2JjliPpWk3TzQC8f50xMMOJqGH9YYtncE6pUT11D6aXtg/16TVSLqtihy5wbExiGzhaJGpqN8qgO3HupA9fb1q8/wVO/+Be2W7piXbo9NZD8jz//C0p5cmk5ZyvrAAAAAElFTkSuQmCC",
        "squirrel": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAUvg9DavqetgbwY+dYyukqHlnAAAACXBIWXMAAC4jAAAuIwF4pT92AAABxklEQVQoz3WTvy8DYRjHn7r6/SMkYjEYOllcY2DpcGIgJouBpQZJF7SJpKsOErZrBJGYJGySK4nBIBVWifoDhJgMBq5UXcnX87zvXUsTz3D3vp97n1/f9zmifyzcf71Sz1pPACzVwRGIHfxhhqlg2VKbqIY7wPrdJTAtm3xFwzw+OK6DomxMV6c2keLXFN5lBygYQpkPWgZcDhrzYbt4O8tk44G24cMOfJOBL4qjuytZgx/UrOEkAtiJUm8ff3AQzcPzYauqvUhJbJm4AK4UvReYMVCa4Dp4OSuwWWChA67JQThV6UHocxIePcqnV+rj55oKEMcQ52EbJBp3UNE9ISUxykdRVaK0Ri3sPQwkslo6GwWVfihs493ypVtFjhc2cuydI1+6AVxw9XCzm1o4VsZjOC19euyyoOHemYaNqvFU9c4UbEExDGSrUCVqwqch6lPs3KLQ6RykpAa8hTisyJUwbG6iZAl8CbHILD+gmo2Qcg/bEVWvngpRqY0vaUzyjKUB97gnq/UsB5OWZPEouI+cv7zBPFWXX1YwQZkA7gKLtz1iDvb9qSM1A4FVgqNPv6Bbnfl0DXq1aR49nRHbOJw5++9voR+8JT0hTXtyHQAAAABJRU5ErkJggg==",
        "feather": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+1Wr8H44XXGdRY/WCxsIkJDjAAAACXBIWXMAAC4jAAAuIwF4pT92AAABMUlEQVQoz42SsUoDQRCGh4AxXtBCEBHBSw5BOwUbU0g6C5tLLYgpfIB7AqOlWGhp5/kG2gs+gSSNvYUvsHiiQuB35zY7u9kTdIqd4ePbmV12if6I+mXncBSwlxTAyusUi5gBS1PwHCb2PDYDFLsbj8C7B4+hjnRaB3q+eMB5YYg1Tyz6ZfGGb8sawL6paihGoUg0RC4dWYxu9PJkJ10ZsY0zru99sRbjmmjAi+vYhsrFnBVxWacu9+CjWTEjmk9RnmPgi02My5a35QYj0h2+SthFS8R6imcHJ+IJVF+gEz9JoIj2kho2YeODBG4J7AlM4lDU8EHEbQdltIgahqMNXE2SZNMX9auEo/n9KqP51pMoMifGGO9wdE59UWXh941iLFb+9BxUqwIbv4hEFzn9K34A/8nipWjT0QoAAAAASUVORK5CYII=",
        "egg": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAC4Px50puHmBAo866MZeVFQvwAAAACXBIWXMAAC4jAAAuIwF4pT92AAABOElEQVQoz32Tv04CQRDGFzHiiRqCUKudoUEL6tOWQmIoLeAFCLyBxgcQK1sJPoA21voG+gZaWNjKcYBG87F7Nzc7e1Gmmbnf3Xy78+eUWmTlyvAkzYoNYLzrMk8zTa8c2EVkM8lW9Fcflz7QFrAFaL0iEFqW81EzvomgxzAPREd4wL04ZpIKlMo0MIijNYwLBJdYSovvENyySVUcUNTHUQJLfP9nztFKPyQE8O04Xk3eGnvEeeQ3MbKwijeq50t2Ia5pG58WJg9nOLRwGdPIv4ouqHXSusGThCFp/wGd9Dx+/z8oSy8pbZ9knIoGVDu32wwhrj3jy9YFhSQltKVPuN0BLZHn8xD0uHnE4B3rAw/Gn8oV0/uF+t7FLZwNa4KsJrYudxez755c0I13w45fUkt/XRl2Fv4pc5OYssLFL/a8AAAAAElFTkSuQmCC",
        "user": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAWPYUu47bqJh2BynnO0aM6oLhAAAACXBIWXMAAC4jAAAuIwF4pT92AAABB0lEQVQoz2NgoA64kaTWiy5m8h8InFHFuM+DBP9sQBE0+w8GySiC8f+/vFrn//8rshiz/v8GBgaO/58MkAQZ/39bwMDAlf9fAEmQ9f9PEDX/fwCSIPv/jyBK/n8BkiAHTGUDkiDn/y8gyv//BGS3/wdZwfj/P4rr/f9rLuCaBFEPB5v+/z/i8/+/NoogI8SbAqghIgQSU0QLOuaY//+PGmCE8r7XZEcQb5s+yKJPGReQbPH/DwVfEHbt+Q8Hp+EK8xGC3wzgQfzfbwGIwfXkPzyYjf7/gGnq/68MZcn/z4IJLoNEATh+JyBCGxbL9YjQYfz/nTqC8f/hXuaFW2SiigiGIGfK0z8A9E2cMYcmjBoAAAAASUVORK5CYII=",
        "user-check": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHI71puFOMg/bmMBcc7anLrENAAAACXBIWXMAAC4jAAAuIwF4pT92AAABQklEQVQoz62SsUoDQRCG90JIokng0MpGtLOzsFEsNi8gIZVlrESwSBobmwiCmE6wEZuzE6sUgq2+QfIG6gsoetnIaeLv7mRvdpNK0L8Ylo/Zmdn5V4h/UP5m7bI5xYJXAN/hJDyA0fYEK0QEkyMfZoC7031gyYfH+NSxg3UfdnGm4wyGPlxFj4q8+7CKBx1L6PuwQ5llqsx6xJOORYzGs2zSK1oY6NjAmy1GoxUR90RZUr7I2nnzEupFIm7mtkxiEtpBjYZiHhWdWBt3yknN4h1dtl+FSrc1V4daEaJtLtTclnfNjgO9LhVOO7DgJ7IFEScenlP3jWtdfNmyRaR6dj3qDBU72obThVvx1x4dTu55zQWJK3ucRWwNLSHh8hFZQNaMPLOsy1nPxC4qKRwwbPwa8vUMPhi20kbBrftX1t2/6gc0TLs2TeaHLQAAAABJRU5ErkJggg==",
        "user-plus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAV6f3vZQU2icIiEhwPec4tfa9AAAACXBIWXMAAC4jAAAuIwF4pT92AAABOklEQVQoz2NgoALgDTcuvYAmxub/////Lwmogn3/QeAFqsJ6sOB3FKWs//97z9zy//8CZMHk/1+BZPx/M2RB+f+VQHL6/4/IguvBGrn+/0IW1P8vACQZ/38CkpcOQAXj/4NYPCCTOez/QAXP/3cAkiz//8CUg0A/2Ar5/z+QBVn+fz7AMMcepB4hyGH//5/L+/+fG3iVVP7/U9KBORQEPjI0g+n/EAcw2gOZnwUY9kMEFSBKU9///xcG8hQIfIaFLMfuBiDJuVHq/xdBCfQoQNiOVfBqMdgs81gGBm6YYMp/GHBj4Ky3hdjxHi74r4FhdgNYMP0/ApQxwAPuy04wY7Y/PJjZ7P8HwCPwcwLMEd8nQAU568FRgBY162GxzIQUifKwsKBQkPX/X7jgfZjr2JwDECnNJIEaWQAAKk/HvycwN3AAAAAASUVORK5CYII=",
        "user-cog": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAlhn42g5Yun3KKkHnb6elXcUbAAAACXBIWXMAAC4jAAAuIwF4pT92AAABLUlEQVQoz62SPU7DQBCFJ1biIKNEVkS/ThU6CkS9IA4QJKCgyw1CR0EB4gqImhwACSgQBTegcW7AEVCwlZAfeMyulfUsUOYVU3yenXn71kQr0PrG9t7DLxZcAJgkPryD0avHal0L8wMJK8D58TMQS3iIEVeFHQn72OVaxVhChUuua7bf6R09riG+/c4h14bf+YZTrnV8SXhvV/Qxk7CObEgNbfudIo3FWYpsQAFRUho1GlPQvTnJlzTUzLIeW8209WzVTrFo2RBkAtHLgGhTGTi68iIsEkTu5c9zW20eb1c97vP3aUK35qIKU8M6xamYc/0g2rKxRuk/8Khg/nGFyZNYBLOopp3d0lJY+irNV/Ap37q4ZlM8ogtEQhedhC7kpv8PLIfP/8LgOqYV6wc4TMXNJ4wc3QAAAABJRU5ErkJggg==",
        "user-round": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA4Y1HB7kW9jLOI6Jo71lTNRlXAAAACXBIWXMAAC4jAAAuIwF4pT92AAABM0lEQVQoz62TL0zDQBSHj+5PRgWBQMBAWodAbCT4QTAkQDKFLQg0AQdmCCwZDrk5PEGzkOAxCBx4VCGjNBv5aK/XuysCA8/8mq/33r3fe60Q/xLl17nD29Uf8I4k5otsExk3BRhkcGAzB47ONhbBt+AVcU8It8uJBevMprLHmwU9XlKZIDTM5Uu2WH6mp2Epvzag8TusEWcPXU41rMKurfkJP/MQWy098J5Kk5EF14juhdhqM2PBEoTXSx5RQxTyZYwKo1vO4LTN9lGxY1jNg2hqoZ1UNs2fw3BFiPU+PGlDHgM5HTcgzC1V9BqStbQUbJqB1zNr0nn+OkmKtZ2e2YGaqMPQdNdX5cd0HVl/UuoBjwZu8yG1w4WB43yqjJaBFVWrY39BjjrpHFvbql76f/4BvgG7S6Vfh4epkAAAAABJRU5ErkJggg==",
        "users": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAWLyNFPYHKdyomXLnRTtltRV0AAAACXBIWXMAAC4jAAAuIwF4pT92AAABOUlEQVQoz62RP0vDYBCHL01oqKUS/AIR0UWQZnA3KIqzKLhFHEQQoR9A6FIdXOo30NGpdXJ1dAw4uBU7u0grwX/Bn3eXN4mz9RkeXn683B13RP/A9PXO+ZDIWhyWmdMEMA6pLco5gXBPT6L8Y1fD93CftWdCG1g6eAACUmWs45Pdx7aR4uOMfYiRkbKCGy3yaqRcwmNb+DBS+vqzLpVVyh1m2RV8GSltre7jzUipILmlo4j/qzLcCOlcjKRVF1ExqDDiOsWYPEjEWeLxQhKv3N1ajHSZqCYqcQdaa+MvF3o+1e67PX7P9LJsFTnz5IqkR1yEaash4nATJZ0q37WjKx4/apnjJm+4ISInwpVpOIUkzGSVV612+QQqu1irVAoy1X4txsdFpglDG99F+CKNRM5CUIT2Vmg0ET+Jad9YJ/EhZwAAAABJRU5ErkJggg==",
        "users-round": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA5/aWGj1lCk7DrtYqeIPL0KI3AAAACXBIWXMAAC4jAAAuIwF4pT92AAABj0lEQVQoz62Tu0oDURCGR7K5GC9oZ7cGRCzEDfgAqw8gCb6AQWysEi9dQI1Y2STqA0RsxCqCiGW2t9AHEJLOehMTSKL8/nvOXsQ6U2TItzNz/vPPrsg4Yusq85T/x44sAANHjIdCyKab8GJZYuiWArgJHYU0cBvAJkZ7x5fAatzCj88SQJbpHAN5RWdDwwkMvZQC8oaJtoY7WFK5wYYi5jRsqW6RKh7lEF8a2tDqcqyaRE/8Ng1PsSjpANp4V/mNlVP41rCIWphzwcycbkk22WH7BRw+8hTHKJxafUviwLOI0UCXtxoFjtjAzfod8CJmcLhQhwrXIQwMkRNLwaHDdpz5M03fzzWhd9oH2eX/zLz35F62tWMyw2kfPH2fayol/P4q8KmeVjyz60q9YWFFjzHq6NOAntLTCTZehltK8wqeN/1w1RbacbjqOrXwBWjRPBOO8OcshAcc6Fmuy/3gG8LqNpfejWCKqy9S12xkAU/CiLKz7OhHMImOlKkwFjnIMF1JXvAa19k/sLIwhi/gF9VB5/ogpezqAAAAAElFTkSuQmCC",
        "contact": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAIlEDnKr11GE8cOW7Fnq4J6k7AAAACXBIWXMAAC4jAAAuIwF4pT92AAABJklEQVQoz2NgwAmYl0wAUZxeBkiCXP8TQZTY/wUwEUb3/0igRAAsqPYfBSSBFeajCn4DKWX5jwYcgILs/38YICxi7v9fAGTx//+M7CT7/x/Agh/A9gkpgil+ZMH2//8r0AVNQVYEown6gwS/oApy/v+fc+z//wkogiz/vwsw1oOciCTI/f8nA8P8/xtQBNmAjgU6MQFN5UcGBnk0lTz/vxowx/8/gCLI8f//iZ7//xtQBJnrQe78boDqeGmQ4EY0H/HG////9QJ6gDA+8RPACCUYICR4wzUUCEJ6kQWZ9kPi7LcCkuB8WExmIgnWwwS/IwR5//9/pAQEev//X4AJfmb6/wdi9fn/CpAoBiYGo/9fIYLx/5UhiQFrssGawLAmReyJlhIAAMiET3NZt8NeAAAAAElFTkSuQmCC",
        "message-circle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAcRKXHGTI1/vvv4tEoDFOEjWSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABL0lEQVQoz2NgwAOYDhobyzigiqnm/weC7yLIYsr9/8HgxyaEGOv8/1DwMwAueB+oJlk00Ayo/i9MTAtmmmP9//+LoIL5/38KQFiM8///grB4//8vgWly////ApgR//+XAty56/9/BdPz/xchHKL+/ydIBff/n0g+YZn/fwOQ8vj/Edkf8v+bwGQBsiA7WE3+fwFkQcb/34CG/P+BEjgs/f8VGHhAMsgg//8BoPLPqIL2QOOYUS0HWWwAFPyKKhiPWxCLdgyL7gMtwuokJmyOx+pN7AGi8f8TZtCx///HgBHIqCqh0RGPbCYs4tYj2w6NYqb+/w8YmBhQEwPr/+9MsfPbUJMN9//vGf/RExj3f2QATYo8YDZ6ot3//3/2A0Vw8v4mBHMF3+4QWEZQwJdVAF1my8382qAIAAAAAElFTkSuQmCC",
        "message-square": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaplgB4J37/woNQop0iVDEBrAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAkElEQVQoz2NgoBCwecz/jwR+tiQABaP/o4GtQMF+dMEfDAx8/zHAAwaW/58SUKzQ/+/AwPv/I6rF8v8vMDBhCiqMCg4eQfv/CyCCBwXhQLj+vwFY0BI13g+ABLlQxb4wgATvowo6gAS///8/SQkOtGwYQIL//38PQEueIANL0dMsIxaFDGz94FSKBpKdicsGADDT2D+35oWCAAAAAElFTkSuQmCC",
        "messages-square": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar5Zwcd4Z+HvyvUR3vwWNvLAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA9ElEQVQoz2NgwA62NClBgIY3XCzS/j8MfJ4KE5z/HwF+QsW47ZEEP2+ACLL8/+4oCAEi9f8dIIIc/7/Ajff/3wBhMP3/CBeU/68wsIJsi9cFYAhy/v9/DJvgL0zt6///v4AsyKr//wGEAAlmHIYF0wWIE4CCjPDQ+8UAFxSGh+cxuOAnmMLPICdCBYE8B6R4hAkaMqAJ8gEVCjDkBqAIstkDFfLaH0UNlV1VG4AR9ZfI8EOOUrggPPKlkQQRyaQQIYiUoBoQgoik9wkhCEuk6v//1yMEoYCtHqgYXZAhHWQsAxalAhg5IOf/rwAMQVZPV+z5BQDItehngabcMQAAAABJRU5ErkJggg==",
        "mail": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXp+keQDxpl0y+0e8Pfw8LeAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA7klEQVQoz2NgoAngCFJCAqoNIDHu9f9RwK8NQMGQ/2jAlYGB3R5d8HMBA+f/LwcFkYCM/38FBrb/f1Htvf8/gYHv/zdUwfz/DxiY//+XQBZr/P/fgIELaPIEhBgn0N4FDIxA+/5tgIlxvwdyBcCC/91gglf+QwW/AXUshYjt+v//izxY8BPQ7P/iILEyIOOEPkSQIRhiGStQiyUDTJA9////Pw0c8v//fyyACzKwAkPK9jIwhAIYEIIMvP4ga7+kMyALMuwDCb5mQBVkmAyyBF2QfVpmAYYgHNBVEGvEYY1irIkBa7LBnsCwJkXqAwAupwC92E9IawAAAABJRU5ErkJggg==",
        "send": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+9tUqg4dgGpEXJbD7TIdUamQAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUklEQVQoz62Sr0/DQBTHXxgbgw1BWBCYkoBv5xEgMbQCgQQMEoLAkRESMJgKPLX8AwS3BUUww0whRrATpAvhR0b58t5dy3a9BMUlbS7ffO993n3vEf3r2r1dtLQLB/BMqXQAXguGNrkKS9x0lYbWiNbrsjDD3/5QWxbTEnPirV/EEUvxWp3/rwYiOSw4fP4z61gQXx7VEfsZvMeV8PhEbJx3Nad4Ioj7gMR4lXKeBbHOGzGOa06Jz/ZPZcfGaFtzykAtpNRIDc2pANeUGcnFsTJwybsgNRaQBAreZrXmaWMVA93lhnSZ3IiR9vCdRdZWibGRmsPcdOCzXKqLyMySsVNIRlOfUNlW8W68TwMPRC+YM8RpuV8TK4ZY4SSKDkLzeREHZfRzs+EiGstxhNS6zHHkhm9+jiM9DvIcFbbFkX7wYY2mD3QscQdxaInF87M/B/8HS5nSpCHG9sgAAAAASUVORK5CYII=",
        "inbox": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqVXTAfwn8RJnRIu7tVymMau8AAAACXBIWXMAAC4jAAAuIwF4pT92AAAA+UlEQVQoz7WSOwrCQBCG1wcSFMV0NqKktNHCPoKlqS1sYpNzRFsvoQiCpYW9jQfQG3gFE0IIFuM+ZtdZOwv/Ikw+km9mkmXsX9l4mOOHrUPAZB3NHB9M0hXCEpC0EUaQuhgf5gh7MNamKTxVUQuhr2EZsiUq04mGVR+lESSf6YYoJUojpUojpUojtZRaailRWpfL5WcBZrG82bGKWrkQcKvqkYY571mLNWzi17kyFmB54xMl8sUCL7x9G2FgHidQ6YSYQNW4YDYUI6phCaR7/gIb8LLhBU6sBdndJemG8GBODF/J+SE5fMOFWMa3WSp/vLP3SAar/5z2N7+a915JbGWoAAAAAElFTkSuQmCC",
        "link": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAV/rpi6vFF98fRguZbysCaH2wAAAACXBIWXMAAC4jAAAuIwF4pT92AAABJ0lEQVQoz2NgoBrgck312oAmxtv///9/W1Qx9vz/IJCJIjgDLPb/xwQkMc7+/58OLjz8/382kmDF///hQDPi/39BEvT//xVEsf7/vAFZMABEcdv/F0AIlunAJA9g+mD9/wQUPqPxAgaG9/8bUASFQHw0lYz6IEG4mSXuEIWfBBjYYbZz9n+DKFREcueM/59gChni//+FBE8/yGswhVB7tv0HeQai8Pz/HwVgwfsgX0MUMuj/72SA+haukCEfGpyM/z8XwBRCHcfAwAOyhgOiEA7Y/v8CCSqi+Jjj/z9g7BqjKISoRAc8sFhxSkcKHKhvWZGjDOJOkK/R4hHotdL//9uRBIF+t5GS0cdIG2DQiWL/NLDYtwJUV10GJawL6G5dEhaygHqJHwALrJ3VwDxRIwAAAABJRU5ErkJggg==",
        "at-sign": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAEnHzkWKc0afgxCB9RFa9TA1lAAAACXBIWXMAAC4jAAAuIwF4pT92AAABd0lEQVQoz31TvUoDQRCehChKcuFQQRCLBLESDfbCJYWYzmBhGxG1EBEFO4v4BuYNomB/FoG8gWAVH8Ai5AUCXkzMIfmc2c395YJT7O58NzffN7OzRP9Y4vPibNuMYks1sLlbYWwF2pxSgM1Z8NCKDz6y+7LZveRt4OVdA0Z5lbkBPE9AG05On5IWXH1aAO69RC3gQR2qcH2BCRtjtVu4DYSswpGIFJxX3oy3qw/jlNIWiuwt40ukMvFoAzkqYJfdAuoTqRCWRfyyW+PPomACJkVUAjBFgXN+bAmofANDDm+IVC2yhg5l0GdqpYCZn4gOOV1KyDMY6HpvhLhI8/gmvUhQXdKfMO84CvY4cez3ntIVJuLINufMqg56ksaUbqAyJR7X76pNdrhMMam9HTTkp6rrj7SuY/C6R9Em81reN+PX4VkVQzMGhq+4WQquNRgGl2aMjeNPgIi82zk64K3vZ83OGkVqWvGhJVq3BRvmpx5Ctxx7CFH7AyfEF/9KON2mAAAAAElFTkSuQmCC",
        "hash": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAE4/1Oi6f9oNKu2bZ18UYcSAbAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAoUlEQVQoz7XSyw0BUQCF4TFCvBbTgSlBBZRAB3SgBDqgAzqgAyWMHlQg3kSO3OTHkbAb3+JfTHKTe24minIRtxNiukqJWWlAzERjYoZaErPQlJhMPWI6SshbQTtiSrqT55iRzCllzIf9749fjwc1XYhp6EBMUVtimmoR09eamJnm5M+Lcn74oKorMXUdianoTExZN+J/Z9gRM+Z1pU1K8vAAwMvSY8eFDh4AAAAASUVORK5CYII=",
        "fingerprint": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAdPQVPJPMoyNRZQrfuIXY1m0ZAAAACXBIWXMAAC4jAAAuIwF4pT92AAAB5UlEQVQoz31TQUsbQRj94q5mTSos9FBbKPFaEDYKtpeCiwg9GirYY6RSKO0hOejBU/ZUKB5q8eghaQ/1aFpK6c3Qq4fEX6D/IGTVREvs6/tmR40e/A47M2++ed/73s6I3BHO51drD/M3sakSGN37g9hMABPx4jWWsRjR2iWWrXD55tGXJQ69ugWfAn3DNtUEVmxiCbGfTFMBLpLUNPBWvMd/Jg8i+QCUDbjLXUdp0YuyhzgxsgO8l5Gk+BP5lYDDiCMZspJ853VBwWl0dOfdxu9vwLkVlEOD33mdftVDJko8s8XxZyhuwNreNusA+edMeIZTFXImc/26jKJLhiOniVgooiMVbEqKGYeosYMuncGFFFFj3Y40Ee2hS9s89A2Yxl8JUF/AsjiSJUcbPjNPBJAqyl6zpTMWELbgcH8XBbutoHZPphwKafZzDSp9G0djBAPlJPix7lJNEb6CxVNTyA32R9FTyQq6oZV0nugPxxIrk47OVH87zo8kYE6dehDq6vuq3KMbL1cktWrMG8KxHVz8u7wMC8Zm2cOEsl95X5adUD6hoUbYqKCWIV8VLVtLoxrnVWMbBcuu4Y7LD2bS6llMDFzQKhr8WdEsWgMgj+rPSk2GNzJDL+jcegeZdZEX/l0vRf4DD8Qwsix1Jv0AAAAASUVORK5CYII=",
        "scan-face": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAj+YYxU+e8tVheEEgCB4svOByAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAy0lEQVQoz2NgoBTwZPz/7wxhmvz/33YAzAr/////R4igPJBZClZYjyr4HaSUDchA0v7/fwKQwfH/J7IN8/83AEn+/x+QBSFcCgVZ/jsgC0K4zIIGDAysSgFQAsyFAKb/ClACCWAVRGinMVi2AURyZyGLcf3/CqLi/y9AEgQG9FoGhluQAIYB7v//P0lO1P//fwNqeIMBPA7AIcCtDxL7tAEWIJCwMgTG6XdhOBcayFeXZcVSLY6wJgasyQYjgT3AlRQZ+FAT7QOK4wEAb/qauc+sk6wAAAAASUVORK5CYII=",
        "qr-code": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVOaqTI/1OhjDA9NuKZ9QPs4bAAAACXBIWXMAAC4jAAAuIwF4pT92AAABPklEQVQoz6WSPy8EYRDGn2DdWkLeRKIk6E9s1I4vQCW600io9lrVbqNFJ9HcdSIh1KLQ+wYardK/27hsGDOz+/LunUQuptlnfsnszPvMAP+NvYjopoXVeQR3ROmxsApJrKP6Ak9lg+GIqneBhyqPGA6repPyNZVbDCfoCYP0LH+apgVN/4CVxi+w3i7B13CRYZQynAuXFY5qyw8Q4UHlFcOxYjiGZypvGQZ1Fp1EoN9k2W7JIP6KMfcQiAtjJhPHlkBgd5xT5mRDszVsSINPeNG2psAAzeTu7SBm3zh1YFpzYFGePcIp7yOK4Suym1NjpuA8k63DQb5Da8iJWOdX7Y6sdc0Oxr+3aU3e38QlZWG4lJQXF9N10bxrm2XI5b2QG/1AezZsssD87fbACpi75JxizJ8cOkfr7Sb9W9cbX+y/FUkAcBGSAAAAAElFTkSuQmCC",
        "wifi": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHPQ2YJXjSoG7bKTKBAnHTABSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABJklEQVQoz2NgGAxAfGn01qhCFKHrYf/BILUWISaR/x8KvjXCxfT/I0AgRIwLJKYT4eLSegjI+LQAJMY4H8gKfwBi8pUC5X8KAFlmQJP8YCY9AZqezMDArP//01qEnbeAXAMG7v//J4J4F82LZUG05P//Gxi4/v8AMpl7gKZ9OgEyrv//Agbe7gIGBvb5EPf8BLF3XGCAOQAqKgA33Qnkl5NzQP5SgYlxADlTgEoYPYGMBqig////kyEsy///v0AF9yM0Of3/DWXVfzOACTLnf4exHIHe9k5S2wIMABEDpGB2AzkoBTU2XkOcuQ9FMB4i+BVF8Px/DbvHTf//oAiu/wNy/PlfKILMdSDyuQFRyUE0EIvg+T9YBPU/YRGM/4pFkNmApikYAATBp8CG2C6bAAAAAElFTkSuQmCC",
        "signal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVapLC/khQKHa5XA7jxYmWT1gAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAhklEQVQoz2NgoAdgMcMi6Pm1AFPQ/n8DpqD8fwWqCnK3YxHc/zUBU1D/vwDtBa0WYxFc/wuL4P//1BV0TsAUZJkfjinI/P8HpiDj/0/UFdxRgCnI/T8MU5Dj/2eIk+K/MjD0/zcAJxv2+CkQx9//y8BQ+tMBksCSHSDe5DnAwMBmgiMpUg4AwrWAHqXtdRsAAAAASUVORK5CYII=",
        "antenna": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAp1DrKdKQDn33xFYZPnLeOMVOAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA9UlEQVQoz2NgwAkuPmBgOJbDwMAny8DAKwcRY5n/j4Fh/S8Ghvc/DzB4/n8AFmT8/5GB6f9PBnb7/woM8v8FwIL+/z8xsAIlOP5/LmD5D5QAAfn/AQz6/78wFP//AdT1FWIkSDIeqKv/vzlYF8TIr0Aj/zsAjWwA68JjpPXu/P//du/8/3H3LqiRvP9RAMRIVlRBA6iRKKABaqSh4Pr/vwQl/38VFP7/mTquJNLjbEBJoPMdGEBG5kONZANK8gKNZLD/XAAUhBjJszKBgSFzDQODshEDw6lpDOQC3gtYBPO/YRGc/xOL4P//w00QlLwxACgj4AMAZYDOSXAncX4AAAAASUVORK5CYII=",
        "satellite": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA4ftYAx6l8LZvLkjVlQ3gaF/jAAAACXBIWXMAAC4jAAAuIwF4pT92AAABUUlEQVQoz62QsUvDQBjFv5KKtgXRQTtJhkwqktJZ0CkoOFQQ/APMXjsIbnUTXBTR2eKkk8HB2dGtLs7WP0AkEZoIled3d73kTNZ+cBw8fvfue49oElM9XRoUxCawkNcsFwhbRXCMPl0ZoNOWqOX+aPEWUcMDOse9JoZaPIdD5TY7rLlY1WIXDaIt4ctPtGjDJ9qVopN+/o7h5pSNES/xmoofgM+gXwFWUpGpxGaaLpFky0s/9rUQk4kKkHYQGjn3Jci7xkYDJYwY9PCvrGl8kwpllDUjojC4aKJV7onBcI/PwGg0WheUp0LV6i/Xqnvhx/ic/BjRmyo/4Q02cKhExIFCfXGdiOecBstEd50up2Lvnvhj9r6PKFANHLhpo9sujsYNGNU/4leXlVVfQdRSaAZSuY8LcX/Wz4zqbuQiuXnAc1H8kjlyU5KJc1ObD2hi8wdsbMXhp1h2KgAAAABJRU5ErkJggg==",
        "battery-charging": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaseC/L7mXu+SdPeO22hBJDmAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA80lEQVQoz9XRPw4BQRQG8Be7Ykls3IAb0KgU9gA6B9haRCJxABqFSiNaEqLlBhqVxl5A4gokRsSfz7yZWRaN1mtm88vu5s33Ef3L2D0fYsBPjl9vGSxBzp2sKZWBY0bjSOPs6klEVVmKTQzsDcaOD5wUOjh46hAFIhcXhTHs+SjqdyCimMdKIciehCj/nDFYEYHBCs5kcI6mwT4aIWaR02jJZbD+wAQve/0FraG66jvKWWLxhS4QfK70vGZ0eWrr0N6umQZ2kUB0dEmdWRgdh1zz4rhRl5c9veroJNC02EwdqrgObUlhWJysuMaF8OfPiv9jHlJgxx6QW9J2AAAAAElFTkSuQmCC",
        "battery-full": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaoK9ksgPp/T2b6PfmXAhsWyAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAkElEQVQoz2NgGCqA+bb/fxj42QYVzPyPBL4IQAT3Iwv+dwOLsaKI/f8BFuT9/8kAbj7f/59gmun/RyRb//+HC7IXMDCHMTCkGoAEQSyQ4Pk/DFZfCtj9F4MEgSywoP8Xhvj/DRz/v4IEgSywIJAp/18BwaKvIFYnYXU8Vm9iBAjWoMMayFijAy3iAvBE8dAAAM3175nR1VGHAAAAAElFTkSuQmCC",
        "power": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAv+ajPIwG1Rz0dRArTmDjKpSJAAAACXBIWXMAAC4jAAAuIwF4pT92AAABP0lEQVQoz8WTzS4DURTHB23RVmMhtiORWJGRvsA08QAspRvlBVjYWZhIRKwQG4kFm641XgAvQOMFamEv9TWmPn7mnrnXHdJ06yzu/85vzr3/c8+dcZyesb3YBbrtLhD+BxbKCwZmDwINl3k2cJ4NDX0+LdRHGIFxAwfgTuAgYcPAnMuUwBYf1n2XTtIJZi3M8qhkCAILCydcxlLShrp4n1Mx7KThA6Px2Cel/8Ab1qQiMXc8cXAu2I/Hft7l6XZGZJhXyXxLd2dVMs2eOvaYEPevNGyJe55fd+ujmlskaliW86go3ZR3OvJENaVnHFl4zovoSnpTn2PREknvktXSD2noU03DJUI93YL1ZHYF0/p10YMxlTAHUcXstAMcVutlbGJ8Bz462oEtJOMmLGymT5xRS5ls/vnoruvV+54/yjeO+7Nx0/i2dwAAAABJRU5ErkJggg==",
        "plug": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVKcYfLHZxpHnOAr3aUVSAqheAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAtElEQVQoz2NgwA2YOwygBBJg/18AJZAA//8PUGIwC3Jf0v//SUkJSOhugAua/YeDZLigPkLwE1xwPkLwJ1zw/39BF0EgcBH8/x9JEJNFP8H5/6Exxozkzvr/FyAM3v/f4YL+/ydDGJb/v8AFbf5/WwCiufL/H4YLsvz//y0oLFU1//9/B0SAxsPC4ytSKHPABBuQo2PpeZDQnyjUFLYLGGqCqzESHpJnBkCw/jsWQYtmBrwAAP/Tqs2IdRz/AAAAAElFTkSuQmCC",
        "lightbulb": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA5QmmURbzaMCONNKCH0TtAKCWAAAACXBIWXMAAC4jAAAuIwF4pT92AAABH0lEQVQoz52SMUvDUBSFn9FaUrWI4Chtly6OroU6uKtLdSyCY4iLm9Cpq+lPcHaS/oEKHTraLp0d3SREYqDQ47t5ze3NQyr1DHmXj3tzzruJUqt0NWzc2+wDWo95do1UXclKFQPDJwEnQDJ6CICjJXMGSHRPKcCsyrAI9Oh0gTuGNUSmaOKA4TluTdHCF8Ommab5iOEAiyhlzBhWcGGKAkKGwCKJg1h0jk2xJzqDLF4RCcO3LF4N3wxby/AeQ329Vzo3kQUm08DcpCMXoi4R66QFH4dyyT7N7yIey9V38KLUjvAm1dFWahs3OeiSrSu8Uz3z4z/aSj98eJqDG+Zn2P8b/jq+hpwzraoFj+mdfQt+EpxbcErQs2D5ROt9lesPxU+YSdj2nRMAAAAASUVORK5CYII=",
        "lamp": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMArFUNSMuM9SFwnOR8NmCkN+YoAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA/klEQVQoz2NgwA0sFwoCgdRkZDGW+v9g8N0BSdD/PxT8RRKMhwl+RdL9//8hJSDQ+f8foZ/x/y8IY/1/AbhgP8ys+/9/wAXz/wdAGKz/v8HEmPf/fwBh8f3/bsAAY/42QJdG1gQ3CNl4uJXIDoE7jrke4WQWmE2c/38jPLf//wQwzf3/J0Jw/v8NUMOLEYLmUEvh4QYBX6CSKACijQ1VMAFizlRksUiUuPv/H0uE0keQ+SgwjXyPQRVshTgyAkVQHiOBgJMIBCAnMJ7/H4EBziz//wCSIOP/TyBKHynVgAS/gRJYPoogG1q44bYIGPVg8AvFnSyJoIwg5oAnrwAASVLZ/04EONYAAAAASUVORK5CYII=",
        "clock": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMADmrGGvB71pmpVyCOSeX9qn7kAAAACXBIWXMAAC4jAAAuIwF4pT92AAABO0lEQVQoz32TvUrEQBSFJ4v42wQtbGNrI9YKuyCInd1WQiy0sdE32BQ2dpbbuWxhq+Aj+ADaWAm+gSxkjcuKeDyZe2d2goOnmEm+zL1z/2LMP5q7veqfdZpsvwdqchKyA6guZ6yVO1hljiU3fN3dHD5ym6YK9+hto35YpedtPdj2VvQzlqNLwA63t3cuD8C1hVvydfQjVqUNOxc/QL2uoapTWER1P4MrOQpuh2KgkM4+uJ7jIoQL+OTaQxbCFia8B0hDmAAds4yxCaFpY2Dm8d2ETzhmRKWDqV5fMMkvB48svWOiHo6AbqrQm7+wml019xclp6SZXORDsrSQkHzwlj5L8D7Nmr5qmr4gKimIK51KSueKLNIiu3aI1qUdrnGu3WXYYivf4ugwsK1/xyY+YNFRjA9tfLzjP0JTv8bB67hh1JoWAAAAAElFTkSuQmCC",
        "alarm-clock": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHaLo9DvG3n0NKJBlTbFwAM48AAAACXBIWXMAAC4jAAAuIwF4pT92AAABg0lEQVQoz6WSPUsDQRCGN2o0HyoHgpYKNjYStVOQ00YLlcsPEE7BTkQFK5sEu4BgwCbYGLAShKQQaxtBbCIqtvEvmLv4RcLr7Mwulz5b7M49eXdmZ94o1fUaXYvi2205YzlkLYvj2+FgDJ0Qh0bYoGPzZOqBjoxISTihUpOgNVdWPSxlYSwDXg1HpGktfINZG1paJdhQCX319FGnyJO0qmI7VVUD9nTNd6Cl0iuOece6vKgWve4cIYWvi/Szh3kDz9Cm3Q1oq+NHWNKj9EoBtCUQFhkOIihamHRxz3BYrjCkVB8M+/AXwQqWGI5jJoK9+GToYyuC/WgyrEsaPQNdoN2p3OexWmUFB8rOVQ1IVXWJX+NAU1flD7rRMl419Ug4F7X2Ja7SEClznj9SwLN1cwgoS5TBrIUj/AQpHzjmf+Fi2UCyaEGiK5iUShsaFnRQ8qQtyQkE09cXL662Xhg57VnfQyv1Edy4woKnnOndx7EqMQ0K0pauo92P3x2t7mZNW12uf/Ce8A+Citp6AAAAAElFTkSuQmCC",
        "hourglass": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+1WpWCVEx3C8F47f0GR7ed0pAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAvElEQVQoz2NgwAE4jOdcNgYD25PGDVDB/v9I4AdU0B5Z8DNUMBFZUAwqyKr9/7sSGNT/3xQAs4kJpsn+vwIDlQTZ/v+EMOb/T4ALcv3/6ACiWeT/L0B4tP6/CIhy/P8dyfeBYKVM8v9FkQSB+kRACiGmwIAikM8kDzEE4SiggCKaQrBWdIVgUzEUgpRiKARZhSmIVTs2i7A6CZvjsXoTa4BgCzqsgYw1OmgQ71gTGNakiDXRYk3eWDMCBgAA4PzC99LkVYwAAAAASUVORK5CYII=",
        "timer": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAIqcMfebxAz3GS2bXk1YPQR4TAAAACXBIWXMAAC4jAAAuIwF4pT92AAABZ0lEQVQoz2NgwAM4lICgAU1Q/j8QfEQTXA8S/IUmaAMSPIwmyLzu3btXBgzkgoqbx3LmtqOKmeSDLPrmjCzGHf8fDL5uQIix6/+Hgk8IB1gC1dwSNlwLVD8ZLqgPNQ1o8ieYGMv//wchLJn//x3ggfETahTzfHig6P8PBNOMdwVEYfoZ//9/ANU8ge//fwGokT8hkvH/ExjmQw3l/P8PTIv+/3+BYf//CWCO/f/PYIXn/38qgHGAlh+AKlRnYOCBWt8P0TEfpBBo1g9o9CiAqHyQQgYmaERBVd4HKYSrlP8fAI55cKyzQs0sQ45v+f/pYJrp/xeEoD/EAgbu/1/hQcscD/Uycz48vBh4/38zgGn5hUg9MKNM/3+DpjeO/P/BsGT4///vAnAE7v//H54cgexTQFH2NUBZBqRI+p/kvUXtPyKKgGAZLN6zkFIIIzQ1fBJATjeMV0FisQKoKYy920llRwG+dAkA88/JGGULJh8AAAAASUVORK5CYII=",
        "calendar": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAoPtQAvJqIAtA1R7U2SNQ43hgAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAp0lEQVQoz2NgwAlYEieAKE4xByRBtv/qIKrofwJMhF1K/z8cfFpYABY0/Y8CgsEK41EFvz4ACjL+RwMCQEGu/98cGP9/Bmmy/y/Akv//AJDF9P8LA0KQwf+/ApDF//8DA6f+DZBg76cJYC5EkKG4ASTIYc6ALIgAeAXRAFUEibd95AqCohgJQKIYlBiQEiUkMWBNNtzoCWwDrqTIwC2DnGgPbmCgFAAAC5UgbEwmEKwAAAAASUVORK5CYII=",
        "calendar-heart": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHtjzdJ5mClHDE6o95ZiDeNpMAAAACXBIWXMAAC4jAAAuIwF4pT92AAABIklEQVQoz2NgwA1cD4BInhBkMZb/hiBK+L8DTIQx6D8SUBUACzb/RwEWYIX2qIKfQUpZ/6OBAKAg0/9vDNz/f4A09f/fwJD/XwHI4v//AagaKhgA5kIEeezVQYJFnw8gCTJIFIAE2RsZkAURAK8gGqCKIIpFTHAfIQGemQcwBZEdhltw2WtHkXdZqIJs9v8/A1EDimA+xEk/kAW5oPHyuQBJkO3/Z7f7f1Ps/ycgCbL+/8IgGsjg//8BkiAfMLLAJiMLsvz/C4xdxvugZAIXZPz/X4uBYdH//wLITvL//7OAfT7QZGRB7v//p1f+B8Y9JDFAAFDV7/1A1cjJxoShEkRNR01gAlz6//9/WoCaFAUYhP7/V0RNtCZA78deXcBAMQAAR+s0Xt6VfxcAAAAASUVORK5CYII=",
        "flag": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVarxRX5qkgyb3gMwHskf+DayAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAwUlEQVQoz2NgwAU4XCeVeqCJ8Uz+////Z5UNKILx/8Fg6QUGBhblZxAx1v9Q8Ckw9f3//wFgwf7//5cnZq6HSVmABf3/GwKNY5kMFfwCFpT/rwB2Qh5ISO//R2RBBoZjRdNlmdAFQWDECWq4FsHiCCFoDIojxQ2oghBgfoCBgVsYHshQ8GuaWNX//z9ggshxFAAVBMURTzFEzJQB2UncTvZAMcsLDKjubAnXDGlgYMB0PMPgFbz/PwFTkGXaBgYiAADHObcEPMcX3gAAAABJRU5ErkJggg==",
        "flag-triangle-right": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA7Q7PU/x4KX+ikqgaQbPGHbgeAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAmUlEQVQoz9XQIQ7CUBAE0HXfcIe6hgPUk/QSSBIkjiv0DngOgO0lqrhJ0zRFkJBh9yOav7MEzciXEZMR+ZbNqWU8Y+oIR2A6eqwQKFCxArVp51BYFVkNSTN6/aBsTe8Os+49mj4I04inx9QDL4fpoh9cS7QemnJS7jXleG+GZIpsij2ZIptEJpFJZOsh/4iHJcDdHOBwk995A4tBlZW1MFz2AAAAAElFTkSuQmCC",
        "bookmark": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlQLy+Kbd7X2RCxZG48doXH2AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAoElEQVQoz2NgoByYe/6HginFMDFe//9w8OUCVJDjPxJogAquRxb8BRWs/y8MM8ni/3coS/7/AZggz/+PcEEFmCDTqODgEGRqjVBAF+QGJogvC1AFefNBcf7tArKgciUkJUw3QhJMBQp07wASYXBBsFYvBoYlYCOggueB7HAQoxTI+AMVNPn/f54BiMH88v9/Z6gg89OwDRAWd2qcAeV5AACRqLn52xZZQwAAAABJRU5ErkJggg==",
        "tag": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVt8DIKr8oogTPrdi827f69aHAAAACXBIWXMAAC4jAAAuIwF4pT92AAABFUlEQVQoz33TvUoDQRQF4Bs0aLaQpLFJa2OabKel+ABpRLBNOm1WCKnzU9hGfIK0voOwyQMEIZ2dnbUL+cE1nMzM7s6dOxFPs8PZj5kLs0v0d1q9W527idNdRsiSPnM5RpEz2x1GtkyuivIEyaymU3foEX6zxUGfaRnf+eqCKZcONWXlVVJTzrdTQXVZWYzuBdVlsNn8iF2N7Iw+xADZnqupGMA5nSnP6VBZanq+VyqaEh0jDT06oQDoChrjkyjGWtB3PBK9eHSMgbqPpqClCFX1uBb0FIkmgir4YBaK3jBcVbNbbmIZWtjOXzO10KEOZOpASwUsqIA59aChb08SGqrS9j5yRX2oLjQGGnv/Q/A1DOmf7ADMN8Tt2p5V5wAAAABJRU5ErkJggg==",
        "tags": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FTfq1ykHI4Kxj0icfW94QZuAAAACXBIWXMAAC4jAAAuIwF4pT92AAABNElEQVQoz33TvUrDcBTG4YMf0aibCKJDWyfvQEQhguJUaAYHN72DFhxEJ0UcpbkENydpxAtQvAE3BxfvQKkpIg6+/j9OzJsGPUvLrw9NcpKI/DXh05ad84TjAfyscWxr7NcpRhoxRxFYsnNaooD7GKkx1SgN9GOOM5tNpg+JjaMLs0Sna6s23p1104IGeLfxcbt1X9AxHwN80AlolN2YTiCPOoYu+viGYj8NZImLPewzjV188Ufx08WJi1Mgume+2zgREe2ptKvPaQCkPhJt40tkEp9C1MAVkXF3CYYOFGZmB2HkrtbQDQ/X7W837s4o9fB3MY7mMF+MpYctZB2RMoU79BCF/iPRYxOvRMo0fH69pueu/GgQrcvRUDR0fuc7rVAzl1XK29e5BQadyruwfJHKv/MDbVDavP7phAUAAAAASUVORK5CYII=",
        "circle-check": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAatuUDhrIpx/xe1tUvAaOIEpJAAAACXBIWXMAAC4jAAAuIwF4pT92AAABRElEQVQoz4VTLU8DQRDd0jZcSAUChygSt2cKkmLQl5AgMAgqQJUET5sKLArsYXAkhF8AGssP4DdwhDYHaR6zszO3tCww4nbv3ZuPNzNnzB/WfNo8vc1msX0LsuLmO7YLsU7AarmC5bJijQG9Pq/eb9Ax6Qq4R9FW3GWbIveE2K+8KM7YUxeBI410DpzwpY1ptwr/glcuO9c4znZQOgl1lMMAJjlSOi68g1ob7/S8w5oC9avMLOCDbhaVigG51lBQHkBzU22paQCZaWEaiAVl7uPRLOEtENfp2MI1VUTJm8cpE4ecPqXvn67WiRLNAwkVEGdCZNC7WxRCZHefaOQm5NW6RC2MnWSrRC5Jih8pkYsXmYkVIsvUhiQiwTfkYL51l781OTqO6ODiI44uA8X5uTZ+wQ7nFiy6imFpy85/6x3/EWbtC2XN6ksh/HOTAAAAAElFTkSuQmCC",
        "info": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAG2rGlO751gupV3sRAkRroL4lAAAACXBIWXMAAC4jAAAuIwF4pT92AAABLUlEQVQoz2NgwAMYV3tO2SWAKiZd/x8Ivm9EFhPJ/w8G3xwRYkzx/6HgqwJMjGM+UI2J1iJnoPqfDVDBw0DTdECMQ0CTbaAK7f9/1YUwL8X//wxRyvn/vyHMJOH//yeAGfowWYiuT2Bnx/+3QDik+f9XkBdYIBSDiCNUiQOQEoNoYLD/DDUsEUju/18L5uV/A1PX//8GkvX/Ib7w/wLx3f/vQEP+fzsA5vE9AFM8+f8FGLj+f0YNMPv/Cxi4/39BFfT/vwHoIojlDE/jGKDWOwA9+QvCif8KodcDPQoX/P8fIQjXDhMEaYdbBBMEWQR3EkwQ5CS446GCYMfDvQkVBHsTHiBQQUiAYA06rIGMGh3tUCXYIg57FGNNDFiTDfYEhjUpYk+02JM39oyACgAFUNnE8a3ESAAAAABJRU5ErkJggg==",
        "circle-alert": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAG2rGlO751gupV3sRAkRroL4lAAAACXBIWXMAAC4jAAAuIwF4pT92AAABIklEQVQoz2NgwAMYV3tO2SWAKiZd/x8Ivm9EFhPJ/w8G3xwRYkzx/6HgqwJMjGM+UI2J1iJnoPqfDVDBw0DTdECMQ0CTbaAK7f9/1YUwL8X//wxRyvn/vyHMJOH//yeAGfowWYiuT2Bnx/+3QDik+f9XkBdYIBSDiCNUiQOQEoNoYLD/DDUsEUju/18L5v3/D6au//8NJOv/KyALMv3/DjTk/7cDyII8+f8FGLj+Q8yCCTLY/1/AwP3/C6qg//8NQBd9QhXUB7qJ8/8vVMH1QI/CBeO/IgTh2p/GIbTDLYIBkEVwJ8EAyElwx/M9QDge7k3/LwhvwgMk/xtSgGANOqyBjBod7VAl2CIOexRjTQxYkw32BIY1KWJPtNiTN/aMgAoATEHZxPCbw+EAAAAASUVORK5CYII=",
        "triangle-alert": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHvepXgzH5DmQ0oTqe0fSYfJDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABEUlEQVQoz63SPU4CQRjG8YeACR+JITbE0sZ2ucHuDdzOngsQClvwBuIJlAMQqG08gh6Bjn6XgCaSx3nnnTEzQylvsZv8k9n5ZWeA80xrdFucxJys09ajmc8kXkm8OVk9GaTrL8miRT5Gscs9MOZrFO/4BTxxF7aLDw6BJn/KIHZY9YFGxnUEOmI7xXuEyvmA2QH3IUpAIBGhLMjECGVBEgOUgiQGKAVJDFAC0higBOTiH8qCzM57ORSPsiDg+lmeHmVBfhxKQX4cSkF+uUMpyG3kUQoCssq+LKqtIODlW28K2Te3QJeh7f7a2NyJZnxaIhyazesyOsOcc/lGOhtglTbZY5DGhXzkLQtTtSz/e/9/Af1f1kGDmqtVAAAAAElFTkSuQmCC",
        "octagon-alert": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVRKqz7gJo8QHOniRGeUyeKK/AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAwElEQVQoz2NgwA1WFxsDgfkuZDH1/1BQhBBj8ocJflGAC6r8hwMnJIU/BMGgH6EUqDAMwpoKVwpU+DUBwuSMhylFKEQoRVKIUIqskIEhFaK0Hqrwzlmo0u8MDFwwhf0/YEoXMHD//wEx8f9/MMXW/38DA/v/jwzIggzy/wsYmDEFDWgr+P4fFkG5h1gEYYCwINcChCDcm+f/ILyJNUCwBh3WQMYeHVgjDmsUY08MWJMN9gSGNSliT7RYkzf2jIAGAO9V3o5Di7BBAAAAAElFTkSuQmCC",
        "ban": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+2obXFSVDsbx16l76lNrlCS0AAAACXBIWXMAAC4jAAAuIwF4pT92AAABSUlEQVQoz32TvUoDURCFLwnZgLFS+40gWO6mEQsF8QXU3kKwEVIYrOwFU+YR4hvEKq2C2GrhA+gD2CSIZKNyPPdnMjew7BR3h+G7587fGlNh9dPu+Dlfju2NQJs/xbGdFM4m5xqrDRGsaEus+UDmduvwgvxPLwT3qbZtnSsq9wP4vrhFnZlHW8BUlHaBe+dkVDwW+YEH6vbpDUGvUdgSEhSbmBxIZUOc8dPBtJEqmmGd5yvuzImiK/jlOULbRGgNc4pgwswUbabITQMzuhE6wIdZxbd1Fb3EIzNy2SqaMacWvswSesRCJbhAbTCRbghqr4eHFLUP+ZQi1Kbkk1fUJe/KjFBXpmtIhPqGdHQYFvWtS3yvA7rmm8xe9xVFQDIZq0ODGEd8o8MII+ZYo2X468lYo7V5q1qw0lUsX9ry9WYJn93xS171q/wDY2jtEuE8+zYAAAAASUVORK5CYII=",
        "x": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAALVBMVEVMaXH///////////////////////////////////////////////////////9xAJ22AAAADnRSTlMA+/xbVVRcV+XkTFFT/awk1U4AAAAJcEhZcwAALiMAAC4jAXilP3YAAACeSURBVCjPY2AYQmBFD4y1owsuOO9hAYTBLvcSIfhOHMIofIcQPPgOopRd7p00XJBV7p0aiHZ898gAYVPgu0cJDAwscu+UkayHKEVVCFGKphCiFF0hSOlbPTSFYKUYChkYgt69u4zhf6d3766hi7GAtCegCTqCLFLDUKgciK4U5EZYCCArhIUAikJEYCErRFOKNZCxRgfWiMMaxUMAAAB2rlIEtOw9TQAAAABJRU5ErkJggg==",
        "plus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAElBMVEVMaXH////////////////////7e1ULAAAABXRSTlMAxf2QGSvO2twAAAAJcEhZcwAALiMAAC4jAXilP3YAAAA8SURBVCjPY2AYHMDZBIugaCAWQdUgLIKhoUNS0FE1FA6CRKCCpqFIIBifIFbtQzpA8EQx1sSANdkMBAAAUE4f4d68IB0AAAAASUVORK5CYII=",
        "minus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAElBMVEVMaXH////////////////////7e1ULAAAABXRSTlMAxf2QGSvO2twAAAAJcEhZcwAALiMAAC4jAXilP3YAAAAjSURBVCjPY2AYBQMHHFVD4SBIBCpoGooEgvEJYtU+CgYCAABXUBFFt5NRSAAAAABJRU5ErkJggg==",
        "arrow-up": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAAx7g3ZEipRmiqcX2zzHPeQS5AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAmElEQVQoz2NgGBzg7T1MMabzfxIwBJX//zfCUGj///9nBTRBlf9AYIapEEMpWCGaUib//7/+/5///3MCqsKF//9LoigFKRT4/58RRSlIIcP//wzISsEKQYLISpv//y9kAAkyiP//7wEVjP//XQAiyFj//ytcEKgQLAhUChPsPioAE2SM2YHiKbAgOhjSgvt/YxFsjRgk6RcAopNsc1szTCoAAAAASUVORK5CYII=",
        "arrow-right": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAA6PhICKQ3xn2xc+T/THPe/LxAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAVUlEQVQoz2NgGBygLQOL4PrvDpiC8/+XYAqe/49FqdD//6YYgoz6/z8HDBalXff/I8A8qGA+ktj/3/gEsWpHscgBi5NMBpFC7BGHNYqxJgasyWYgAACNMmn/tRroMAAAAABJRU5ErkJggg==",
        "chevrons-up": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+1mlUd4DHiA64wsExo/yGplRAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAu0lEQVQoz2NgGGrAawmmGIv8RwUMQcf//4XQxZjk///HUKr4/6M8ulIWoIgjulKQAAuaUggfTakimAu0TAQhxgHVCJRrQOiG6gMqdYALcscDFXJOACr9ugGhf0sDA5v95wQGDm9Ulyb//2+G7k02+///Px9gwFCIoRSo8Gv8f6CpaApXlP7/b4Om8FcDezyqqSCFDAxoSoEmFjAwgJQixDj//w8H0UClE5AEQQrBShGCDA+vQ+hauSGVKgHXwFhzbf68FQAAAABJRU5ErkJggg==",
        "trending-up": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAA98fpatVoT/4cEqCym1uXKwgAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAvUlEQVQoz2NgGC6AcVsaEJxAFRT6DwYLUAT3QwQVUAQtIYIXUAQ5SkND5///H4Bul9F/hKDYYwjNrI8QZPT/ZABTeB8mKPL/vzJU4Zd8qCCj////YKVAhY4wQXGQQ5TBCr8KQAWBCj/Fg5SCFDJABYEKlUEYrBAo6ABVaAAimkAKgd5aAFUINReokIGjSgCqEOICkEJUNwLpLwKwgIUoBDPgCrmgChkYZO7AFDKwQxWihuF8ZSyxZS3AMKwAABExd4igUKmBAAAAAElFTkSuQmCC",
        "diamond": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAA+Ie3qQgqKlu+Z8cg3kaaOZOAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA9UlEQVQoz33TOwrCQBAG4A2BNIJsI3gCwcoUuYFgJYgnMHgDj+AJFFsLT+CjTZdz2HgAuxDxATrO5rUzk5AtEvj5lp3ZTJRqW+4+imXmXAFOMuwBrrmACxM+tITDnaAIk9CdwVNzOFAqAFgJiFUxmkNOC8hpCSmtIKUWWkqgpQjHtrpl3tYNUt+G3gh++DxTaOgnVl1IfBoi3aoOvPktHuDSHOJ29m1csx0PmtIwMAeZkgjF6r/46gOlQV48tpnSNl+6uJAJgevy6tJQQEorSCiBlhJYUQZLymBBBczaqg2YcjYNo2hobWiz8T5qOd/ePfJb/5Q/AEezIhH8ZW0AAAAASUVORK5CYII=",
        "hexagon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAm/jeEr7vTwYvbCh5XoQyeuRYAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAtklEQVQoz2NgwAdYFko5oItxHPv/P6cBTbD4PxCYo4pN/Q8GkchijkCBHKAB/0UQYl35//8rOrA8+v//0wuYGLv9//9fJzAwcMv////5AkSMMx7ILkCWBYJL//9/W4EwRx2sUP//J7j5jkDOBiDN+P9/NMLOrf//CwAp5v9/kV13/78BkOT//wFZEMIdFUQTxBp0WAOZG1t0MBRhiTjsUYw1MWBPNtgTGPakiD3RYk/eWDMCCgAA9unBt4E02S8AAAAASUVORK5CYII=",
        "pentagon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAB53oPPNOsosSyiTddWTRBkPFAAAACXBIWXMAAC4jAAAuIwF4pT92AAABNElEQVQoz6WSv0oDQRCHJ8lx5vAPaQQbwSfwrGwEL2ArBFsh5N7AtFYxT3B2eQIriwh21vaJhb3oAwh3iQkh+HP2Nrc3u4E0TjG7fNzNNzMs0aYIPo8ba/ALOHfZABy3NvNGCi6bklUSoP0OzGXZF2DxtD0EHkvmd4A+0QEw/TDdhMCpulwAs/sVvCzuQQ941WyX/xrr656uQ2TVz418PgNpQ/Z2xucIWSwaibDk7EzH88ZUR2pPHOKOqvi14TeOuKGZDXsYk4eptdxKB01ljyX0lZ0SdCXcwpxzC1cS7mPCeQc/Et7ghLPTqGqTHL2WE0VS7yPLz4RHMFHN5Y5ey4lqUq/l6o9UynUtD1m5+QirVyL0vvkgLHc/MKVaEDExixFRrCwYlmxRPBs6fCjY9Rv9P/4A9IfFGMpVPjEAAAAASUVORK5CYII=",
        "triangle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAIAzo92CqhTvRy3ygT75rxOo/AAAACXBIWXMAAC4jAAAuIwF4pT92AAAA6klEQVQoz63STw7BUBAG8KnEn6BJEzZ2TZyAAxAnqBtwg7oBNxBrGzeorZ0b6B0cQZU0ks8bqp15lnybSb7Fm18yj+g/cc+j+Ks8AQ+7a8Fkb5VdLidWGWLQQaq7BjCtAitVNpERRdipcoY70RpX2VXGmBPVcPFFWUfiETkBFgp047FUqBBDHn2JYhBPhXqBOBL1AnEE6g3iCNQbxBGoHKRROUihPiCFKkASVYAEqgQJVAkSKAEqUQJUoBwBylGe+QWZPmxk/kRbX4uFR7M89dUNQ7PexVdifsMK7+jZ5YYfOQSySrb+r///CXsgvg+/BXdxAAAAAElFTkSuQmCC",
        "square": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/APUnPHzUp4e1SBlYiPOeaOyAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAbUlEQVQoz2NgoBRwd8n/h4OPKzaABUv/o4BwsMJ4VMFvD4CCHP/RgANQkOv/XwWEBUzn/xsAKcb/n5Ct1f8vACT5/39AFoRwRwWHqCDWKOb6/wczMbBgSzacaAns6wRcSZGB0xk50ZpMoDgXAACGBd1WWUybQwAAAABJRU5ErkJggg==",
        "circle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAahsOxtbx+pmpewKOW1SJLddjAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA/klEQVQoz2NgwAOYXnXOWKeAKqYV/x8Ivi5CFtOo/w8G35sQYoz5/6HgmwBMjHk+UI2P7MUjQPU/DaCCJkDThEEMQ6DJzlCF/v+/SUOYG/P/f4Eo5fz/3wlmksr//xPADHmYLETXR7Cz82HmQMz/BvICB4SC+Sz/fwOQUodogAH5/0VAcv3/aGTBrf9/Acn4/wLIgoz/vwIN+f/dAFmQuf6/AgPf/y+oAeb//wED1/8/qILn/y8AuugjqqA80E2c//+iCt4HehSrIFbtWC3C6iSsjsfqTewBgjXosAYyanSYQpVgizjsUYw1MWBNNtgTGNakiD3RYk/e2DMCKgAAkmDCUN8R2/MAAAAASUVORK5CYII=",
        "octagon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVRKqzwm6owe0w1o6eHlcYzi8AAAACXBIWXMAAC4jAAAuIwF4pT92AAAArklEQVQoz2NgwA3OFRsDgfkdZDH1/1BQhBBj8ocJflGAC6r8hwMnJIW/NgoCgfR6hFKgwlQIqxOuFKjwWwCEyTEfphShEKEUSSFCKbJCBoYwiNJ6JIVgpd8ZGHhQFIKVHmDg+/8rAFmQdf3/Cwzs/3+jhs3+/wUMzP8/ogrK/zcY2oJYvYk1QLAGHdZAxh4dWCMOaxRjTwxYkw32BIY1KWJPtFiTNwPDWSwZAQ0AAHFUyCqQhIlvAAAAAElFTkSuQmCC",
        "square-code": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAA6Uf3/ORnVvVGTrFIvlANhB9AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAs0lEQVQoz2NgoBQwV77/Dwf/phuABVv/o4AIsMJ4VMGvF4CC7P/RQAFQkPP/DwGEBYz9/ycAKb7/H5Gtlf//AEjy//+ALAjhUkVQLGYB19FEVEFG/f8JbP8/CaAICv0HCf5XRBYEKvyygMsfpBQhCFToy8BgAlKKEAQqBIYYM1ApQpD7/39nkHOASjfgF8SqHbtFWJ2E1fHYvYk1QKgc8lijGGtiwJpsMBKYAa6kiD3RUgIA3n8cUt00/bEAAAAASUVORK5CYII=",
        "box": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA8SwFE75s35xZSNF6j6/2BKtDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABIUlEQVQoz7WTvUoDQRSFx2RBiUWsBCGQNLaaynpLG5u8gIiNnbZWppC0xspSexuxFkQsrQSfwBcwK/iHxeedOzPMTFzS5Ra77HeZO2fmnDVmVhUHo3KaNR+g05+CF0gd52wdrduUbQvoyABOI9vqwndZPEP1GFjrBD56xjTe4GvsWGMXfq+0e++6Uoeyaj/O+dS2zH8Jk3bkwy5ahtW45x7cyGtBmoNU74q820R9Vi8ThVXQZ/cJ8N3rU72bHk6cPqe3HaA755nqjVD1Ob0JdHc3MDk01/6OM9iE/j9owMwXLvKTwkuO5LkErxFuwND61nV2KJTjVurcuTPOQnsxa6nFAhOLfRggDYOPDWSx8YaRB6w+ivWhrY+3KZ7uypl/yh/k7xYayUjKUQAAAABJRU5ErkJggg==",
        "package": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMALPFooL0G4NEQe0iOVBirD8thAAAACXBIWXMAAC4jAAAuIwF4pT92AAABLUlEQVQoz7WTsU4CQRCGB2KQiwU0JHaa2JEQEkNsIZhYangCSXwBX4CArY08gJUFobzSmo5KY2NrYWGJpxcoTH5mZ3bdPbzQucVl97vbL7sz/xFtG1HrdLzJSg9Avb8BX8FjkGU1yLgJ2QeDOgtw7tlVE/h+i2ZAMnFsb6i+wgWwfFZWuBRfj9/eAWlVYJt3ddVnPF+ymddz57vnRcywDBx53zEwYlgMfea8hwwr8L6VmS8EJt7n4af17TNJDyxcqM+cdxlXHBTfzxN/eEYeOt+cQqi161EW0qOtcQaWgP4fSAD9L9zVWjvYxjU/d/TQFvIlOqZvTbmeQr5uIp174cmJQlOYxm+LV7GBQYslDGkVCMNgYwNkYkP0btsTBiw/ivmhzY83RdPb8dY/ZQ228C48kwEDwAAAAABJRU5ErkJggg==",
        "layers": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAasn3ClCgJhc7juzefbNCeUDSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABaklEQVQoz2NgwAc4xBIb0MXYF///b1aAKsb5/j8Q/JuALMaq/x8MPgkgxBzPAwUO3gESf0RgYr37gVxFBoYgIPV7BUSsyh7IeQpizQMyPqeDWG5wFgNDGUg+hYGBRR+hh4GhC2jSJwcGVmTTIXYGMHD9/yyA7DpG+/8JDIyoPuG4/f+/AAMH0OxvcJ+wJwNtBaqpAfkkAMm3O4EMFhm4T8C+3QsJLLBPbsB86wA1KQ7k/uUgN/5XhVinvADqExB4ycDAZdQAdOdXmP+BqoHM+P8LGHjB0gy++yHmMkyz/3+BgRNqkONrIxGopUBXyyNZCXbeX1THgfwI9QjYGyD/g2IU7jkw598ETqC//9tBgkFsAgPHapASkDG7Ghg4E4Hh998cagHU6GJg0LFBTAE5Bew0oL0L4NExz/7zS3h0wCPOcwo0CQAjDmsUQwNDFTUxYE820CA/i5rAsCdF7IkWe/IGBlvU0ga8OQUATywu1A5jjwAAAAAASUVORK5CYII=",
        "layout-grid": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlWekcA59OYU1wlKbGoUkYzhAAAACXBIWXMAAC4jAAAuIwF4pT92AAAArklEQVQoz2NgoBSk1v////+HJQPD5H4g43sYSIztPxj82sC9HsJKAAqyQpj/H/BCGQFAQXYo24AZyigACvL//wAk9f8LMP7/BOcOtOAnJSUlf5DgFyBDHyzIAXWzAwuU0QAUhHnkAA/Ma0BBTkg4fGFg8IeEzARQMO0zFBQUFDnAwMDjCGQIvyYx5Peiar/NgGKRPcIirE7C6nis3hyE0YE12WBNYFiTItZESxEAAOMMQCOoJAgZAAAAAElFTkSuQmCC",
        "grid-3x3": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/APUnPHzUp4e1SBlYiPOeaOyAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAdklEQVQoz2NgoBRwd8n/h4OPKzaABUv/o4BwsMJ4VMFvD4CCHP/RgANQkOv/XwUG/v8fGMAE0/n/BkBBxv+fGBCCDPr/BRiQ+QiCckE0QBVBWrhzuPkIaxRz/f+DmRhYsCUbTrQE9nUCrqTIwOmMnGhNJlCcCwDovoy1K20JtgAAAABJRU5ErkJggg==",
        "shapes": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlQRJ0L1b5TsoYXcu8z5+kcvAAAACXBIWXMAAC4jAAAuIwF4pT92AAABQUlEQVQoz6WSP0vDUBTFL6bxT4JaN7eKk5sBQRehThYHMV9A6+CeIuJaF10rCDqm4ubUxVWkk1s/Qgv9ANpaoxXr8ebmGV6SST3LCz/ezb33nEf0e5WOssz0goUMXAUOMrAAjNJsDKx0/Tq+2rhIwRoGm3hPshzQsAE3AWfw6VALnQSs4pWojLdEtYc6kYVgQ4PTGDpEho+8BnfQW2QV8KLBZSj1EzeVBhq0f2BDb780Jzr9Qw5r11w4L2uXbu8iZrSkRejQNp9NgZZq7JLpxwNMKXhCW3KKKbPo84Y1XruN0eEZAkfgsyyaZ6MrlPOlPoYTEmdVnI7hpPyuiHMdWuJREfs6tGXWMh50aIZpGE88mwY5zauVvSjncTV8Xfn/EYUWqaKs7srDjBg/Bjrms+eII7sefw9vQsPuLx9d+re+AYUh45r7ESUNAAAAAElFTkSuQmCC",
        "component": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAA53c5KkdJY9Eh387N5YE0deGAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCElEQVQoz31Tu27CQBBcpwiJEpCFFIky/gI3iNYFBaXFF4BEkZYCUZsylV3S0btJfgCJP4Cej0CyjQRRpMmeeMXHwHY3u6ebmZ0TuVvTz2usDng25vSArWuBb9DqXg3mgT36ALQGwHsJnCHvPwbYl8AvtEQG+LHAjsjIApcohpUQvyXwCeiMgOiCPKcLx0cRInNf0+TI0cfOrRnynhNr4yzG046e6ydZRrWeG8BENjg6oINN49B6bpxqH0Z95B8hduZSjGIcINOnVbXSxkqkqrxUFhJlmPdFeX+LvKgCUQciDtLr9CFOiZKnMrkh1Dpu8q110MXRFdMw0NjQgNEo8tDSePOP8L/+AE/19U8STU/MAAAAAElFTkSuQmCC",
        "blocks": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlWPSZzDCH9p4xjV+Cra0vhEAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAz0lEQVQoz2NgIABYDAWBQNgBRTD+Pxh8RVH4HwqQlTLDBA2QBBn/f1YCAvv/AiiCn0CUPk5B9rb7QHN+RaMI7oGY/qcAWTAfaucEJEG46wKQBDn+fyyAMJEEEUwcgnDHIwSRvIkQRAoQJJOgQfcZxXOIQCYYDEiC30Ca8v8vBFGRBVBBFHAam+BXbIK/UGMmCUT9/4/F9kEhyPr/J0KQ/f9fsCDn/1+T4I5X/P8NLMh3H8WbPyBh148ieBwiWIGs9NsGaDC/DBSEAQkH3NkEAA6TI8rjJbXnAAAAAElFTkSuQmCC",
        "boxes": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///9MaXH///////////////////////////////////////////////////////+ffRXzAAAAEHRSTlP/AFYK4Koo8o/It4NIGWyaWaaw1AAAAAlwSFlzAAAuIwAALiMBeKU/dgAAAXdJREFUKM9tk71KA0EUhQ+ysvkBZTK4WGyiCylspxD8gRBSWCnoIyzYaOP2aaK+QEBIHRCsAymsA75AwAcw+AKxsfbcHfdnVm8xzHwzc2bm3DtQ/wTynjZ/Ya/vfVZh2Ae8hQuDKRiN2IGvgJ8AwzI85rLHIzZPJTgGJkrdAPUCao4oF3DO5DDkxqHRFMYihy05+vxN2qgEfaSROHCzK2xw6UI9AmqmAlUAxKoKFdgtw0P4C4FhgucMtuhQfQm0eXkvstA6VANmmVNQegYnmobwnZ35yILaKZsLQtr4okROhNUtjVXocJ7aHYErdrhnhT3ISitMOa7EF3ZkNO9azYFo4spCNwRupfccAOnyxkcKN+RFTQOIsBftW6hO4Mfy9kDenkHHJYG72Hb9XOMeTNqk7DyTH0HzlIciRwc8y0Bd87VFNunEGQ1pTy2weedFl2KylGZeIWmRSjp6iTW8vabSPEvcHeppDYVjfBelGPx+Ah1XfkcpfgBC/laFCrpidgAAAABJRU5ErkJggg==",
        "database": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAllLu2w+EP6cr+mWvvnK/hfMDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCklEQVQoz2NgwA049RIlGsUeTUASChJZ/x8MfjmqwsQm2v+Hg8+SEDG29f+RwK8EsOB5IPPLwexN2ttk/IHMP2CFQCHxAIgmVkWgMEgp8/8vCgg7mfz/LwBS/P8/ITtO//8HsOD/doRYxX+Y4H+L7WBDWaub/yMEge7zvXP2CsS9CEEkABH83owQsaiHCn5gqGsB++qXx3MwlwFKsk4vUq8MgHMhJBxQSfBjAEKMVR7meMMCmBi7MMJHn69tnxrAGlmda4/fm5+RhexhtmvAo/NzE8JJnGq9zvafTW4kTaChN7n+f0UWjAcL8qInBgcgxQdMNkLIyeYBlgT2A3dSxJposSdv7BkBHQAANLU7wPX6mlIAAAAASUVORK5CYII=",
        "server": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEX///////9MaXH////////////////////////////////////////////////////Cgr70AAAAD3RSTlNVqgDkg/ufYQQrTW8pbmCZmhVUAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAfElEQVQoz2NQwgIYlJRmJwoiAbGdIMGW+P8o4KsHUND/Pxr4osSgGY8u+PUQg/b/zw8YkAC7/f9LDGr/v6NaXf8/iUHx/wdUQf7/QmDBxVZYBO0/EyuIVTuGRVidBHR8AYbjsXoTa4BgDzqls6iBfAcc8lijYzSOBnkcAQAGqFVCTSpR4wAAAABJRU5ErkJggg==",
        "hard-drive": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVarToyhEE/dSkbUIeMcJmZrEAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA60lEQVQoz7WSOw4BURSGj3c8Chot0WpmAZLRqYRSh0LoKERhAdqxAzolsQUbsANLEBmSIeH3mHPduXeIylfdfDn5ZpJziP7FKMN0pRtaYJyKcDETb+wByzA8lFk2YRcYEyeWNZREaYOj+4gAUyEDQJ2TtvwRk6NNnKXMcbQGQ8qQG/UmieJuVEmKqJIkmr2iSpKjEfioU9IvV49xH8bnySAO6hZyyH+X0RalOrpcXmjjtDRpOdR/70HI/Y0a2GpyvKBo9efXE7iqcof5c1XrgocikFbOQx5JT5eT5460Ufu1+Fg74yE7+M+13wGCx/15JiqcPAAAAABJRU5ErkJggg==",
        "cloud-upload": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA4zBXp/UdlEa/0olsEXlXesOUAAAACXBIWXMAAC4jAAAuIwF4pT92AAABNElEQVQoz7WSIU/DUBDHLwPKFlYUISg6BIaFgMFg4BuwBEvSkvAB5pAMh8SiIEEihkbN4AkWwzcgZWsIHcmPe++1tB0IBPzF5fp79+7d/1KRf9Pj2fok8u6Am6jK9jAaVegWTvsl1tTv9KKvcVDAHbh+EH8bhl+sFnJgk3uSVg4bJD2b1EPOi9vDb5lcsptl05AsbJrMh7xTzcwVGzpFKsUl1ViTORud1qyHZ5FZPsru2iGvpvuwsogV3kuVTWeyDpHM8+ZgP81fG+hJnA/p5n2hKxJiXepOR5kvPTzhyhVmpbZywza1yx/lPfV5bk0w6mavix9oxQwxBHSyOUVWoddgEQ51n0/WkS4noOUdR6BBrxnvqqNlE8H5GZdNW+iFdp9VKO0Ky+CEfg+D+Ad4uvRXP/snzL68TkQcnLAAAAAASUVORK5CYII=",
        "download": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FboTF7WSR4LnCEghp0jjMzsAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAw0lEQVQoz2NgoBJwNsEiaP8Zi+D//0NUcPoGiCB3JUKMM18IIqj4bQJckP3/RwWQIJP8/wK4II/8fyGQoOL/jwcQ+oE8hf//mUByCADkiv7/D5QKQLYeyP//HyiD4iagUiBAVQhSCgQIE1mMHaBKge6CcZn/G0CVghVCuPz/P4BN/f8fbCKECxVkuCjLgCkIBVQRZEQXFACSbP+/IgvG/08Aknz/0cACoCCHParY5waQBmVUQUgy5VgmjxD6mNVAcfIHAF+6ptSGbC95AAAAAElFTkSuQmCC",
        "upload": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FblXh9M1gsDnPFKhkmoxWLNAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAy0lEQVQoz2NgoBK4KIspxvT/vwOGoOL//yIYCuX///+ogKnw/38hTIVApQ5oCj/+/y+PaipQocj//4qoSoFchf//gVJIprKCeP//g+QC4IJ8INcABYFKH8AFOeqB2oCCDIrfGxD6ewIggqwn0JwPEsQAAyPIZpyALAjhMv83QBaEcPn/fwDz7D+DKQgXJphshkUQCqgiyPj/J7Lg/P8CQJL9/5cJCDFO//8FQIrrPxpYAIrK/ahiv8ERqo0quA0S68vlEUIfqwIoTv4AYYSo09zKT2AAAAAASUVORK5CYII=",
        "share": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaob4ZDK9wOlNEm3fVzdQCa5AAAACXBIWXMAAC4jAAAuIwF4pT92AAAAu0lEQVQoz2NgwAuWZWGKMdd/N8AQNPn/3xlDof///18MMBViKAUpxFAKVoimFKjw5///81GVsv7/P+P//87//wNQBH82/P/PMR9FkDk9guH/f4bWMnRHAQUxAe0FWSEOgQgyp0Ocuh7iZIgg6/9fYEH5/woIQab/H2kt6P8Fi+AWbyyCEEB3wf3/DyAEef7/BtP2//8KwsH9/5/Bgmz/UUACWJCrHlns+wKIOVuQBb1hieapEhzEGeDKKACDW7Mrh32KpQAAAABJRU5ErkJggg==",
        "share-2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAE+8i971a0uBqf6ecRzEjPTkSAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA/ElEQVQoz2NgIAj41px6gC7GGP///28BNEGL/0DQjCZYDxL8jirG9v9/5NT//xNQBFn//2Zg2P8/AEWQ6f9nBgb7/woogiz/PzAw8P93QBHk+P+TgeH+/wYUV57//8mAuf//AWTBSUD3uIb8/4/sp+v/IeAPhCtV4r6QwRrIbwUJboC4Wf///09Z/v//azGk//9fBlGYD9MHDArby1BL9SFiX5Et4Pr/ZaLk//8/ULzMDnLy/v+KaD7+yMAgj+ZjrIJYtWO1CKuTsDoe4U0vJG8ySBWpYwQI9qDDE8jYowNrxGGPYqyJAWuywZrAsCZF7ImWcT+W5I01I8AAAKH01avuKkaRAAAAAElFTkSuQmCC",
        "repeat": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+1lAUwWP36BwYbGGKSwAaMhPAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA00lEQVQoz2NgIAg4m7EIzv+ogCnY/18IU9DwPxalLPLYlDriV8q6uvA/EjgAFjT/jwIEQGJc8lgEDVHFwNpZ6/+LXUW3iOv/RwcMJ3H//4bpIvb/fzG9yfj/K2aA8P//gBl0jBCHoQYy2/8EFO8bI5EMGGosJsAF4aYxyf+EC8LtVfz/Ay4YD1XJJP9fGC74/n8BZhzk/9+AEVtAzgJ0hXGJ/78HAGketDAWhjgMBXxcgEWwGGwMinbxXQFEpQqCCQjFm3CAHCBISn9iSetIgYwTAAAdTb6GFcozqwAAAABJRU5ErkJggg==",
        "shuffle": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA4CCQBRj1ozNxScXPXrUCYMJxAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA/ElEQVQoz42TsQ7BYBSF/6BBB4PY20ewSGyYJELSROIdTL/BYtI3KE/AG5hNDB7AG2A0NpImJHLcqtD2XuEuTc5/b3Lvd06V+l39miBufJuLGmUuNiC0tiG05qbfW40N/LXzFHonDarAVdnwOwy1goWotpGIMYkHvEUap7ooZeqXRuNUmTngqhZQb8Z2MixUae9bciUP+wLoIbG8OVFd+E125iKcTgHJaIwYuhICh0E+4M44GBpHJuYR2MyjFa7Mo5yFHfOIULnFc8ojjzCtMEucSUAq0UkfICG6pRrE0ImQRTtE42IWd94W/5EbMTZiwMQoiqEV4y3+CFE9AAbX1JTbqOdIAAAAAElFTkSuQmCC",
        "refresh-cw": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA51XJ90FLC60codpuhC+k8OkIAAAACXBIWXMAAC4jAAAuIwF4pT92AAABT0lEQVQoz62Sv0oDQRDGN+olKDEXQWvhCm1ttLBRS7HYiHXw0AeIWCmClgYLk0IQbCJYqE9geXkBsUonaGmnwVMSTv3cPzPLHWnzNbf7u9md2W9GiKFo/2Z6Y3leLfJTIbM3CaV4SYgcysSuQFoUPj4sy0uGuHXwCUg6zePqCvDZIlhU64pelBpARLCGuG2PlCJ1g4HjEjNcxQHDCcQVi7y7+izBd/xQ3IUpwMAGFgjWHCxI0GlxZKAOGUHCaQo7QRA82zy/g/6M4msQ5tBPb611Y+wAx5RF2kCjE6xmrdZqZWOstt1TUnrBtf48qorn9hhGCE2dWg/EPMT6v2/gt3tKTzi4LrhdfwS79TO2Wdo8OvKU02yi22SYvFpWlHS5jwToGeqpxrcJ9vUQdC4Pq6rB1C41J5NuauLQQbHF8D5t4K4dxfOs1Wpo18zQDkH/t6Pc0h7Sr6IAAAAASUVORK5CYII=",
        "rotate-cw": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA+kJRy9/uCKBvrh6GMBbk8sIdAAAACXBIWXMAAC4jAAAuIwF4pT92AAABMUlEQVQoz2NgoAoobkkU87ADMphDDWBit+T/A8FHZwYG1v8BULEd/6HAiYH//weIGFM+TPB/O1xw4v//Xw89r9Px////y3uoICeQrQBi8K7//z8eKmj4/+MEiBbeeKAJYEHu/P9JMFe8ggly/P+oALWwa1U8VPD+/59QdRvBDgALrv/vABXUhwuyy/+H6mYoBQuClDD//wqzht0YCE5C7PmDGT4s/z9hCrL9/4fMhQQd4//vyIKQoEMTrP8vgKn9/f8ETIv0we5Ec9L5/w2ojgeB+P8GqN4EBdT/jwWoAQK24RcDatABwfz/fxlQAxmoWx5sD2p0qP3/tgHCUoRHHKf8fyGoNCiKwQmICRjxE2CaYIkBGGuSCMfBk803A4RD4AmsG9lz0KS4FkuiNadOBgAAUWvFBASmvREAAAAASUVORK5CYII=",
        "play": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVqvrHddIxgyhlfd/M3I24rNnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAtElEQVQoz2NgoBz0RFteQBdjif///5cDmiD7fyCwQxPMBwn+D0MVXP9fIxUoqoIiqP9fgOHx//+/T6ALcqz///+zAJogA2/9///fL6AJMrABHfbTAU2QoWc/ssOgggyeyA6DCTIgOwwuCHbYAXRBFqDDfqILgh0mgC7IwGj/vwBDkMH/vwFxgti0Y7MIq5OwOR6bN7EFCLagwxbI2KIDa8RhRDHWxIA12WBNYFiTItZESwEAAD3JmZ+s6kzeAAAAAElFTkSuQmCC",
        "pause": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAJ1BMVEVMaXH////////////////////////////////////////////////c+C/6AAAADHRSTlMAVaqf5tcJFJ5sahUqB8yFAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAaUlEQVQoz2NgoBhwm5w5c8ScgWGzz5kzzgVQwdQzQHA0gS0GRIdBBeeAOGcWcIKpU1BBGzDPgBlMHYYK6pwRYJA5o8B05iAD45lDo4KjguiCWJMN1gSGNSmytwATbTsDQwUw0XoUUJ4JAPEwyvFxzjMWAAAAAElFTkSuQmCC",
        "skip-forward": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA97on4wpXj0oWOoGm0Hhm3eAXAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAwUlEQVQoz2NgoA2IakbmrQKTfPL/ryHE2P8XgKjz////V4YLMv4XAJJsQLH/H7fCBPn/fwCSTP+/KP7//yUBRZDx/2dm/f//PxkgC4JIDv///8UD0AQZouX//3dDF2QwgjkBWZChBeiEUnRB1o0QJ6AIMoCdMAFNkIEN6ARPdEGGcPn/fzAEQU6YgCHIcP9/A3GCRv8/TiDGImxOwuZ4rN7EFiDYgg5bIGNEB9aIwxrFWBMD1mTDwOePJYFhTYpUBwARpc2f7uASOwAAAABJRU5ErkJggg==",
        "volume-2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlYzHt27jPVy5wqbTEJZKJIXAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA3ElEQVQoz2NgoCEw3oAp5vZ/MYYYS/z/XxiCrv///zcAMTiLkRX+/68AYs3/YYCsECIo/38JQuFHeYig/v9vIIq3UFDq/38BqCD7//8XgNR5kNaPDFBBhvz/AUCFILH/AmBB9jYHBv//n8Dq///vZAAL2v9PYOAB6mJg/P9dSW8DTPAfA/P/HxuAgp8YIG5RYGADqYr//wBFEKzq/P8JKIJAVQYM8/8XoArmAx2p//8AEYLYtGO1CMlJWByP1ZtYAwRr0GEPZKzRgSvisEcx1sSAPdlgTWDYkyI1AQDrQ8a5gVYrRgAAAABJRU5ErkJggg==",
        "disc-3": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMADhzVaVTIlPGh5HuyOm2UfgJ7AAAACXBIWXMAAC4jAAAuIwF4pT92AAABgUlEQVQoz4VTPUsDQRTceIYQP8KBIliIqRSxSP7BxcI6KawUFG0sEywEK8FeTm1sbWxsIoJ1/AchnZ021mJO4xEj47z9SHIYdIvdvdmdefPevlPqjzG2dXR5n09iqwE4orthbAV2XAywXOjAuOSwVJOf++sbh1x6vgXnqLYmm1kq79qL1T5rPETHXJ0C9pzSEvCgN68DIZF/17ZDp2P0Y0khyyV9U3GZhahxKZDwiCt3tYw25waKPO6DHr44ByhlgIpaaBlXiCgC+AWezgPnOj6QV2l0qFNM1YGudlYlaxKfqonnrJTjTMBj3KoMgwfILyIK8KY2r5lLjTY/VAj/CUUP36reVTskCMitAVOINSh0kgx9mn6ELoF0shIoh54OJJbEHi1FvkeaWBLzgmrzDbS1eUlT58c000BNpykFccWYQOybghRMrQ14yuAntsgWZK1tkZPPMWOvlIcfrmrFRj7xUDPk+s0wsm1sg71sJxpMWuhXKyq17LCD/9p79I+QHD8JoBXgC0d4DgAAAABJRU5ErkJggg==",
        "guitar": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAWB3e8HyQ+w2hwmquO0XlSlsLAAAACXBIWXMAAC4jAAAuIwF4pT92AAABZElEQVQoz42TMUvDUBSFXwItqWDIIh0VRFxcFOuouIkOKSh0tBnFoXRxTaCrg4O4dnGVqIir/gChTv4DwbU0NTQSjufF+pq8DJrtfe/mnntOboT4x7NyWmaGi40SrAOjJY3ZPlAq7SEOMdLgIro14LYIO2iKEO0iHMAxfF5o0Gsh0uRDiqOrjtbj1b2oSBY7Ch7xeFOXcFuxmjzCR/LiBQo+ZRBxXth00VigyjCvWpFzsGOah8v4EpwayQy9bQJ7LIwBNfealGhaLrqhysLcIZsIk1Mfqyx6ZPt00dllchcqruQjeyMQqtLy1TUbTX0bjH/+Nbt+QDT1WMVYdCbTTMYqiqFwZQeZyW+jKs2EHInSOJjZ/qRL1oRoKD82hSibssfs29Cew9LUQpRLqM89Ma/bdmEzVpHI9+bYOx8w1tmlX0x4AGzdHQLPeXj+89G0vWxlUFtL85LsLNDW0no/8YK/fpFvhBDQz/MWtUcAAAAASUVORK5CYII=",
        "drum": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAV/ur3gktuXCIzEGfUxWRq31tAAAACXBIWXMAAC4jAAAuIwF4pT92AAABkklEQVQoz32Sv0sCYRjHn6gzTZNoqDEEKZyurTbDoUgEb0oIBIu61n7pqtBkNIQ0uOlg0Jb/QNDg0JYITQ35L3QJYhTfnvd977w7qJ7lnvdz3/e99/u9h+jXumr71+EnoiBifjiPCkVgzXnZhI5HCutSqpkPr6YhhRaf12Np4CIFrvh6YVZp+LGShV2DU/u0HnylvpsTrZU+W2tJWBQses/d3aFody65/exzt+vuUSfdctPAoGafzt9MZDEiCugo2veQt8vBKlAIA0OupDBGWhbXNCPkSqpeNdCkKXzZ5mzDz9hgJW+XMahoeHuTptV1OTAVIls5pkk23FbRirjDHMOqgBh2nTTzZTgQlmNThw2Hsku30jIQqyzh95E3udKbguShJXLgLAbqd2TR9cAPzQRMI+mHRADRvzCCdz9c4mEIMfDBJOcZBipeGAQ4gjJGeRe+NDBkw/tAxoUdYFnMo7A+hpDzRXQgzGzVgeq56DZlhlrNG0jCUMlGb1y23R+P72JKofiJd6i1vWonU18w6O/6AUYCdlO1aGpZAAAAAElFTkSuQmCC",
        "piano": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXxDCN/vc2Sd2c44EnX8kn8AAAACXBIWXMAAC4jAAAuIwF4pT92AAABN0lEQVQoz62SvUvEQBDFR8j5GSVXKsjBFrY2Xp0DQUEQBBsrEbGzsdBCm7Oxjr3FKSiWWglWBvwHFOzPxspCzi3uouhzZ5O9TbJY6Wv28WOZeTMM0a/ybydP4hJbaAP42iqwsRAseZ1jXg2pOg0LF9WnKXGmvu9aWIM8V89SiI6tCBxpswb0q86jl9byIswZeIV65laRGNjGaeZGgSxrBbKfJILcv0j72J73nHZPmRF82BXwuFItYQCfuSXwwHWG77mRK69NdMtQR1hxIDVVRAfe4VjBRMxsCrEtxI1g10JAQ3C0Q+MufKBhFx6qmr0qUI3wOG1coLsDNIvAuv+AoaQ3ht/sDGwltIzYxxM7A/2YvBei9QY7AwtiOFg4IX1ZGzThjvnMSy2pm55QUfqyLsM8kgf0V/0A8Ng61R8yVbwAAAAASUVORK5CYII=",
        "clapperboard": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVa7zzGZ5FCCg4pAyRAgJgdaJAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCElEQVQoz2NgIAhKs8XRhXhS/v//HIAixJ65/j8QfEQWa9X/Dwa/HsCFeLeARb6k2f+H6efItAcJfVYtYMj/rwDV6Q/R+V+AgeH8fzuQEF8URGfO+v8WDAyH//8FCZaAdU4sAPK/1O76//83SBBs6+cDDAysEDNAgjz//xvF2v9fwcB3G2zbf3egINv/Tw8Y5P9/aVUGCxlFgHRz//8KkoG6fC/E6UCVDOySEJ2eF2Ch8P//NYg7VyKFENTln52UIEC7ACiY/x8NOAAF69EFPwAF+bELfhREAvJQwQ/Igc0/TAVZQPGBAPHgoONED6UJoIRkjyr2uQGkQRhV0BCS5qYgi3k2MFAKADt5MggIK6h0AAAAAElFTkSuQmCC",
        "ticket": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXa+iBvnolDBS5gucR53luSAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA20lEQVQoz2NgGGCwrVAQDB4bgkjxbJDYCv//KOBLF1Cw/z8a+MHAwO2PLvhlAwPb/8+HlEBA4/8/EKVj/z+Bgf3/H4h9TP8/gunz/wsYGP9/ggiy+n8D0/r/BYCCfzdARKcngEju+2DB/98XIBzNVf8fKMjxH0TCAVDN/wYG1vf/oVaBtZ////9fAFDD5P+fERbZ/7dcAOH9D4A5ifX/lwCIOff/T4AJcv7/y4BbEJt2bBaBnPQJ3UkgxxegOx5I/sDwJo4AwRJ0WAMZa3RgjTisUYw9MWBNNgMJAM7v7uqjL/RiAAAAAElFTkSuQmCC",
        "popcorn": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqLdRzJVf3W9/JTvsEwj92D5jAAAACXBIWXMAAC4jAAAuIwF4pT92AAABt0lEQVQoz3VTv0tCYRS9/ip/ZPQMoiXMqVHjTUFQW1s6CUFhDQ1NRQRBi7W2GEStNjYE+R8URLM2NOfQLpqmlXm69376NMEzvPc43/ede+653yMaCc/VeXg3XbrdSPS5YBzYBJ6B2o1DvsPBukPm++RXj3sBZrL4yqO5A8wZLpwFyvuYd+NzEmiWlHQBdbrHqR/flASmlKygvkWhWaKzAr0m0VHyAat9d178jCbf0D6MHMcsix8LRfwKN5nEP9TLTPoxhFMmfcNkSsnq3uUyWradw9PSdVTJMdS6RdVGHNuSG9pEbnwQrWCeqAhNT14ufBLtc4u6hcwBH1pEOZZTMU0zRQEJMo8LXjWJrrC+Hw2iDFv0iri22eFTVaIo61RMmzTOdjwiFUeCbR10Q25RiHPmhAtczITs56NBNImy7C2qrRPvalJY7BVR4oWCkjytEvHs+M2LKJu0k1yAd8luj2grMmya9UQ3IH4VPHOpLA7ckoHiHo/iUbxO8OwN5Iu7ka5k3UDOZOSGNFTJIICaHcX0Iqp2nGtS1/0ACr1rkR2YunNX7vrkiUOGz6zIkWWtxax0eeTP8gfJjVJiNMffjgAAAABJRU5ErkJggg==",
        "dumbbell": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMATohf9ckU37lvCKc2PiZUgRFpAAAACXBIWXMAAC4jAAAuIwF4pT92AAABiUlEQVQoz4WTO0sDURCFb1RiNAkE0VJUEAQRYmkXY2MjBhvBatOkCmgQ+xUsxUdjY6PYCRZWwc4UVjY+Kn+AiK15uIrg8cy9u3dvsMgU+/g4M3P2zqxSPeN5//QfuwCCxljdIS87e3kAS/iJWR+i6MRwQt6DEV4+YugL/FZnwKRlSbTfPGayyoqFGYIKkFN5BOcRHAbmkx4e1RBwbKVHaKnqNh/yuLbwlVLenmhj18JEiVL22fCd9mpUpINirKFcaVOlyZrG4330TWIAs1ri41DuBbBqxfSjB7RzSvVLOZFK86y8FMMTaaktLBKm0PYoTZCIgQfUCAfxy8yitKGBTkmnD+BTekiqeAW/X9I7ZdNEezU2CdaNHcY7glw4Qi01U7gqq9AmDyuvvUahbdakSNEdbXAih1VwpSkWGzf9Vi1Maw8zdUq/LNSDyhoD8Rh9ShPi1XOO/E52gnuwWULZ3Sy9Ldyk7s2a0pvkbJZnd9AZ7S2mZYQLywfOBlfXMn44wq64vJnr/ZP8AWT/E3c/XYJOAAAAAElFTkSuQmCC",
        "goal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAKROpi9Ty5FC3PGB0x5xAsGtKAAAACXBIWXMAAC4jAAAuIwF4pT92AAABlElEQVQoz32Tv0tCURTHr9qPlxm8JWop3xAKQWRLS4NWEDQZDa2W1BAEVquR/gfRX6C0NiQ0uAQ511D0D2gQNJaZmtHj2znnPfP5Eu/yLp97zvd877nnKdV3zSz3gGUs/IdAD0oQ571gV6x3vUAw0U2LqBLUyk4FH/BFUGkcG7OTc8AjQ6HfFhwDDpQbxlHXlStdA57EkrPQIJqGQKelM5KZNFzmE6j4salsNnfCzAPoYfEpcW+gomoULfUgN5LcKApynR9SiInP8TSdV6R41QsYAnMwrrBBcBgffpjWjcrIz+OQ4BDeNdQsGEW2DSmyRVEmp1PktqXpQYNec0WpFPSgaI6Qx4z4IHdNdYsI7QZIMI5jhmF8knluk59yg9I8TwI73hTyfJ5BKQDsXsyugXdNu8dJKiurpkKkwCtEe58FI+Q0KTDAT1BklqaqKLUbSinXW3tLLGXaXQ7/vcwULG9sKgU882YaaOjtB5kgvdP7m1f6HHXmy3YEtIzOgMkU0KpnncOpLTLbz7pm9nL15a7vj/ILWoohXLATCuYAAAAASUVORK5CYII=",
        "volleyball": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHQ/Z+ZRqe1Xvy6g3vQTl9MLTAAAACXBIWXMAAC4jAAAuIwF4pT92AAAByklEQVQoz31Tvy9DARA+TRRB8hK/EonoIAaRkBgNDUbDqzAIEeUPUCwswiAMho4MjYeItRJhJTGZWE1MWOVVeaX5fHdtKRK3tO97d9993909kX+iYvOkf9n5ibVEwfAXyrEmFxaZkW+sFqUI4iUsdMecW7xMMf89UgS7yDbbg0HpJPNBMTEN3EgSeyJhD7nIF+OaJBDj/1bg2MAEwQuZxsi90WdNtgcXjrDZ0JlD/kAtVCLwEBFTn1tkitI0Iqtguqg+gQGCq+hVcBp9ho7ilWAU8SgbrSLWvUL1AXz2QSZyRzBJrdJszI5UIy/niEs7dln2FDXRVXhh6bHU4EMFPpIhRkVZuUYvffnj6vAS9FuLN+nAMyuA4QubRAGsp4wrGz3HmSSXlofh13km3ndsMtoo5GIMGB8lukMX8yaJmsB3RhFLU5KKJw/4nknch46MNme2XK0jNQ6V1wbiFjrIOvxuOnq10elqOcRqFylpgI2uXoc7ZyWZNanTJYr+bNOJtIE2dN36wIw8TT94mlhanK54X564jlTZijmCYIld846mF49BeQq3VXY2ElKXONqYKD8wCbt/T9H4/xxt6bxzC78/hMnT3x/Cz/gE4yZuEej4O1oAAAAASUVORK5CYII=",
        "footprints": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAr1biLMqdZHhGi/EZBA7QzOpzAAAACXBIWXMAAC4jAAAuIwF4pT92AAABeElEQVQoz3WTTU7CUBDHp1pEUSuGuNeFMTExQOJCoxESExe6kHgBXOtC1yZG4wXaxANAvADeAG8AexZyA0Xkw8+/M/NopVVm8dL+eG9+82Yo0aiYuTjxosw5BToPEbgLju3I4ZzAbhhawMYSED5fQrdORSyGYBFJogquh5kN5ImucEy0t5W9NHASLV7TDOPsa3sDT49XF2VOztFTOI5XXs84Z1EgdOs0vtXmcfK1fWBH4By+1NaMS/IS+sFOsSXkPYF23c8ZY8GESJyqJlV7DZ8GsrHs1+miYI5zwQW90Ydc/ZxURIfIiCmHmxVpkq2OJ9yTZuHoEM2q4xHPAWz5jprZ6Qrsa2MzsoiIfdkUXvihIRVXpIcCk5ZCC+/kjyCAY2iTMxhWAPmK8wtSh5a7fqA9NQ01s27I42/FBspo+JYk0wvmIRvMz2kcLWt2jqlU1qOQcjj+hSWBbxFYQ9/lEYQjJvZCBNoC89E/+i2w+eeLcFbvmqO+lh/axwEbUrUczQAAAABJRU5ErkJggg==",
        "mountain-snow": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMABe1HnMv9qVUjkHUV3TdkV5vOAAAACXBIWXMAAC4jAAAuIwF4pT92AAABMklEQVQoz62TsUvDQBjFL7RQKkGif4DQVYcEnMVujhWHLs5dXEJxcLDQjm4u2k3o6CYUXAQh/4n9A5xaE7vI891dLvnoddNvyB0v73u/y31EqX+o8GLmi02sfXEfuS+eAhNP7AHnm1oQw4Y+HtZiAzCh7Q8kAp6nOvQJ6Ar4asxQGtER8M6UoTRiJeDdFnIal/gS8KSd4h24xjKq4NyO2fu9F1f4pm6aUhzqoBquVIvGSCNrOA+e0mjfOzifLzTaJAfnsrtwzBL+dvacSYNu0TWYiCgdbipfVFB77aauMuNYlx3F7d1rChxlKpzbaTF7xOWB6s9NHygicYqTMsXg3XmDuZFSg6++LGBucXlv8PUdqIPjz9LTE8NyaUEsxuq4DXiVqB1fnG0Xw/6mNsj++Av8Av79Awky0cB3AAAAAElFTkSuQmCC",
        "tent": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9ZXEfhc15LALWyPVRUq9UcrRAAAACXBIWXMAAC4jAAAuIwF4pT92AAABEElEQVQoz62RMVLCYBCF/wHiAGrlWFEkNwBPEG5AvAE3oLZRbqAdLTdAbuAN9AbYWQcy6jjq524IMdmfDl6X75+8ffvWuaOocZEEV5GBE6Zt3j34s/Jgk+9nBgaeIBrbSX1Ye+Ov4dLPBJEHm3hznFvAl2WdO/h4MLBFGjI0cEk2omfgPTczPuvsHOZdeK3BMzbOxTzV4EgbmpBVWRDqOg3SpLajfm6fKhVnpUkpHfF2ux23k4R5CcI00WAl1Nh5dbJCJVBPbMVw+R/qVKuIEUOp5bGAbSmtq4ebS4HTAq6kXrFVwwW/BdSDi60ayvl3/TJWWzWU8w+L465z29ywnx86iDHaJBraKtoP9/5+mP4AjhXeiDytWPgAAAAASUVORK5CYII=",
        "flame-kindling": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9Qokwj3WdY+uUuQan2TnJPnSAAAACXBIWXMAAC4jAAAuIwF4pT92AAABWklEQVQoz4WSv0vDQBTHHwkiFXSqoiIkSxwEoZuboEsXwerkqDg5pWB3cRAchOLiIEKlOOjkP6BWIZuLOLgIdnAUkYBGS9Cv7878uLuifpe7fHj33vd7F6I/dbzTzQK8djG7BVRMOA7gxoQbDN9M6OMO8aXOLIQesGrMQUR1xBWjEqUCMKqXzmOW2gj10lN8UC+wrMECQpde8KWgowPL50D9alTL6VADh+wBbgZ7gG0eLyLkk/o4IxslWa5UAoPSWEXJA5nGckSPVC2Um7wMIFYs1XEmlmtOkOsKEZ+zfYwpkAMOL3qbQFVN2YBUR4s++QNv9at7EuzCeCPrZGVo36V/FBTX0+3UzFxmHeciEE3cI7PPEGG5ZNcc5DCQdkJHLulxmt5Forw7kZfQYjO/zpqTVnLrBC7I77U9pA8g1Ob9yGPS+jP7N6MtmdBa8vGe3uZD9jL2c/W33N8dq9VrITYM3QAAAABJRU5ErkJggg==",
        "umbrella": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlYek9/2uyxnfckIQVDsr/zbAAAACXBIWXMAAC4jAAAuIwF4pT92AAABD0lEQVQoz2NgwAtMnLEI7v+NRfD/f0yxw///26AJcSzP////W1UDshhf/X8w+P4AIcYMFfv//zdC7TIg9+vW6HgglQUTYwRyKg2AGqYDGQ4QMR6gZgkIs/H//48HwCyW///jYJqewpTO///VAG5l/P+fYDr/fzDCIab/vxmArfmG5GaO/P8CQOr+/0/I/tD//wNIyv/fgCzI/f8j0EH5/y8gC/L+/3aAgen/V9Swif+vAHTldyUw0FoEoeuBLmX5jwEcgGZgAKAd/uhiX0DWOQqCwf//EFrkAoGIG3hBXkksgmb/J6AJ5v8/MB8W64j0+V8yHkPlelBgNKAJngaK/UK3CJT0FmC4iXfJDHwZBQAB2sSK97xCTAAAAABJRU5ErkJggg==",
        "sunset": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAbh2kU+ZKvvhZ3JA5C4AT+QFIAAAACXBIWXMAAC4jAAAuIwF4pT92AAABIUlEQVQoz62PMUvDYBCGz7QKklYCLi7SDOLgVHFzMYiDo0t1cFAEN8HJOQguBSEdO+sszeLuJI51dfIflCKa4NDH75K0NDGDqO/wcffwfnfvifyTTvdL4NF7CYTfw7mWB9XWcQ7O0oYuewUYQ1CA1QCj2MsP7SpsFzbNG2vcmV69nFrV+DwO0Ph0zVQwRqs3zKDPjXkHI/OsEWVwgFpVVo9RBivwmlYL0Bxv2sIReTwTmeFtst6+7Vv3cOjWN8PpnLsa/qqQnUSdHHyCgwu4zkGfS5GlScg0H3jJUVleWdxYN1Gi1O8krenBsUlObhAmrZ5Ds8KHwnOt9KhaQPxQC+4UvmhlWpGVnW2R1b7C+knW/lyWT0GRKzbfFJbD0u9/0xeFcdJtRmzG3gAAAABJRU5ErkJggg==",
        "rainbow": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9eSJSyu6oD0NG2BuygU2j1FuAAAACXBIWXMAAC4jAAAuIwF4pT92AAABNElEQVQoz92PsUrDUBSGf0iCaSni4lAcMinUwXRzEGlGEcTo4Kgg2EGHFnwAI/gApU/Qiri4KIKDS/sGHXRPVXyApLUdNPye5EYSfAM9y/3Pd+//n3OB/1DvFxv7v5CxbpHBk5tneoNJTZzcu5QJzd7eSRvW67YcCz9Mk+akAxQfRFRTWCOPlNojR0qVEtPN6uljEtRP4DlDD1vxmGeYNudjNuvLea2GH2OH0VC5HcNWMHR15X/lFJdktHbvk8s444rAHsuSEG8tf4iGXX4KbLBaStd7E6/GCVCw6LYlQT9ccsRbMRi0oDPENsvSy02XY9j0ZPhUQJxA3mpJ05ePf8Gn9xLDOZMRBpI/I9Nsdg64uMuPomT12BQ4hhVIbDNTMK0KaiO0Ay9TwFULpofCZl795foGQLzHBAr0et4AAAAASUVORK5CYII=",
        "tornado": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaqQPfbFGUvhC6FwICE6nIAnAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAnElEQVQoz2NgoAlwFEQBIiAx5v9owAAoyIouGAAUZEMXTAAKshspoQDlAlIdVYzQbA4XzEfY8g0uGI8Q/AoXtEcIfoYLsiA86UBWSHHMhxmajhDkxGITdkGs2kkAXI0gp8uhCq6E+BzVQ/0QazagCF6FCB5AEWTZBApiHTKTDjCet2AIAlPE1wvogqC004AuCExlPxdgSY9dDDQFALunpB00pUVzAAAAAElFTkSuQmCC",
        "wind": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVaoKmGzr+komyz17uBmEbVvRAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA5ElEQVQoz2NgoCGw7sQU48n/vxpDMP7//+8N6IL+////T0YX3P7t+v+v6IKczTz/vwBpS1T7wII2+f9zQJwgJQgAaWe+DzR6MQMD6384SGZgAVFADSxwMaCTuP5/u/b//wQG7nqY4GqQtsvM6/8HMDBMFIQAsLUzQN5wwPTweSyCHPn/BRj41v9HA98MkGyHgY8MmILfgZaja6/yJC1yYI4XFJSYABNDePP//18boIIotldABVnR3A0BsEBWUtKtBwUQEWExwwBTkLs+F1M7C7JFDEjOqMCw5hjC8QjAvGMCDZM6AD0E1c0SIRWoAAAAAElFTkSuQmCC",
        "thermometer": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAq1WcYAUfR/Tj04IyEXuHIYkxAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAr0lEQVQoz2NgwAd4nU0uYAhW/v8/HV2M5z8QHEAT5AIJLkATzP//7/3/v2iC9f8FGP9/RxPUBwl+GhWkkiCrPEjwYwCKIOP//wbM//8LoAj6//9xgKf//xcU3fP/L2NgyPr/E1k/+/8fCQwMbP3/C5AEuf9/BlH2/zcgCTJDTPP/b0BIEKt2rBZhdRLI8SbOaI4HeRMEBNADBAjQAoSBZf7//z8d0NN3+GbrUrw5BQD8OY6sav9lFAAAAABJRU5ErkJggg==",
        "zap-off": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/MUKXFITq1Zq7D2cit3olhgnAAAACXBIWXMAAC4jAAAuIwF4pT92AAABdUlEQVQoz22TP0vDUBTFHzwVa+tWRKcMla4JgoMdpF+hH0CqQnFyNeDSdgu4CG7SQXAQcWhGcdG1k110FfEDhBRFrH+O9933Jwn0Lrlcftx7zkkixMwaxLbbGQWmK2HVdAfAjWkrSHvcLPjA1KBlz6D7oDo1aAtpU4OTRzyY4byHqgZrLxiLAkpgkKAnCiiBZXfIov4kqOAzk8/o1plo4CNnqgW+0MaFKKBf9Og6RWwmUVulhzg3VGaqgo5H0Ym9r1yzAGX0OgPXlYDNJLMvlRnW2lXDSxMealrrYRge45uHewS6sLbN8B5vLgFatWKGV2EYPjNagjHQUOsx7Si0xKv41XGNFSr9utF5roe0dS1zKW+jaIimDctVGWkg5oD3/JBD34DWamuJQpc+h5VVmywT+FpAKXSVS8fLoXKImMC6TYBrEX8K3LWfC9cyfhkUebSCHwZFHmX72nUfaewOaZDWe+7t3wFHpu27L1cOnlwMo9k/zD+wGPReKkzyaQAAAABJRU5ErkJggg==",
        "landmark": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXgkRn3nXA7IwbFTF4EI4dGAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAzElEQVQoz2NgwAdY2ysCMMTc/v9PD8AU+/8/JQBTDKh2AUKMqwwoYNGMIgoR28D9GEh9XIAixsAAEZ0AEuOuBzLtNoCZINHvICYLSFoJCuSBHAegIPN/NGCAS5AJXVABZPwUQRTgyUAqCHFl4KxgYGifAGLBwPk/DMv+N3D8zwKxYOD/fwb9/wKM/z+BWCNM0P4zw/z/Diz/f4JYMHDZloElJ4D1mAOIRSqYpIQCNBmgKQQFgFIIG7pgAlCQB13wACgVO6ImBpEA7FYDAHZZEMVS2gSOAAAAAElFTkSuQmCC",
        "scale": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA9T5M4gqnjZshy2O7EHhpEJDNAAAACXBIWXMAAC4jAAAuIwF4pT92AAABTklEQVQoz63SP0tCYRTHcbOs1JSWiiBTkIZAKKShKYOGRq21pabAxYKItoKCxv68AZtcvUuz5RtI30HRK7AuVhp8O+d5ugkiEdIZ5PC5ep/fOY8+3z/V0loPzLo9EP6IKah20eYZUutzP5BcOc/zXaWj57TaCF21Jzhg20nYsd24YEgb9zQHgeWs9jeCwcM41ZyNFEjR2L3Ul/ph1cs5BAlz+ii8epiBE4Mb0PSwABMGK9CoWYzEoW3wQU50LIal/VQLQkFjKIZogp4epVXkw6I0ZR5NivYYbxaPuauYfAvEwrgWszh1XgQv2A7EWVQcpJEb5l0mU5AHigr6QFLIR4aYYl1Gky85OuRMXgcVlCFL9zpo1C5xWvHK9pLpyewzoeg3+5zViQ6gdWsjbZXl9sw+fdfpmrelSHK+j3/Ivne9Ux3zdy498Tv2/Hn/9QXEjR93B2AB1QAAAABJRU5ErkJggg==",
        "gavel": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FcDH6jb4D1sxJ7tLIkOza2sAAAACXBIWXMAAC4jAAAuIwF4pT92AAABEklEQVQoz43Sv04CQRAG8AlQQEgoLhaGxHAGemm00AYsNNY+AIUPQENBBzTW9iZa+ADY2mhDS+BV1kSM5uLHzMHC7QwxbHOXL7/MzP4h+n/lH4c2PMOBhWN8mvAU+Gpq+AHgVoUXQE1Tht/3mjLsFbohFdiiq5CeMyQKab4rkEJaAg7lG9AyVjKgxRow9bTh08sO3Fx+rgE3zLSfpHQAvPrw2FcdAQ/rLMdFZVKRi+YGujGSedr+ZQsj3v1RMCjDmE8+aWXmFJiW7Sso/eEsrAIGunrHwohO8KthTG3cGUjFNw9HG0jZm/Bwu3I7IFXwZyBfz4+BfJHJk4ZUmMmeY/XcnjmM9GMtzbCwj/3mvU57rCV9zLqx4tE50QAAAABJRU5ErkJggg==",
        "briefcase-business": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlV54wlJYI0vwxy1z51c0RTnAAAACXBIWXMAAC4jAAAuIwF4pT92AAABEElEQVQoz2NgwAMmPxQUlLNEFYv4DwatKIL9EMEfyGKc/6FgApIg8/8vRUpK6v7/DZAE+f5/B1H1/x8gCTL+/wSi9P8LQAVYrf6jgMUBQMG9/9HAbaDgeXTBXwwMbP8xQALQNR8DkJ3Meh7oLqjFCAByAk0FU9ywCPp/QQhywUIWJtj/fwEDy///y5C1Z/3/78DAC/TXcrifWGuB3AtAM4HgYzVEbLs8iCcAEfz/36e5SN3iCIQNEvyMEnh/7CFO4m5BiHlsgLtz8npo+FoiO551ksVDuWbNAHx+5/j/GVXQ/n8DA/v//wcFkYDM//8FDKz+6PH2BWhyPrrgN1CKu48q9hec8riTlJCA2gYGmgAAiSom3klB0yQAAAAASUVORK5CYII=",
        "handshake": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA/FhTm23isT71Is0wgg1925ukAAAACXBIWXMAAC4jAAAuIwF4pT92AAABlklEQVQoz6VTPUuCYRS9+JVIOgS1hQrtWU21VFAQNBRUFjTYUuEkDSHRkP+gwSAIwpd+QAWtgQpBS4T/oH5AEKJmJXU693nUTJrqDs/H4Tz3nnPf+4r8M9xbMbOHVpMDu07z6kN2jDG6A8aR48MGwWd0xnEKnwQv0BXvBA9bl837p7jurwQnsZ1O7wNVrbaOMircE5gSiaIcMRrublDj9oCSuMPoayoM4oPrAhal2CKKeE2eA8Qkr8SzJUe9oM41j4xfibdAvSDiR4NgCo4+ceeoJisSwAvBHB4VjKpEPgjhTczC5zNhNOahqUmy9LxlGbVMZxMXYUgulcvCVkJvHg1WlhFSVaIV61/JqHKlqhlry8RyRjWkaNvTBr1MSCrYIE/btjkNG9DfbhBP/dJDbRlb0aJMWPKgOqFtsVTvnCasTpuv0ep6gkUT6v9SWuK01zVNiHJBvqn8qBEXweumQEMNAoNx1Nfa49TsDuPke8aUGtDO07Z0UJHkGOC0cxyN5crQrPNjSMeN5a4I7JWvfhno8z/9Bl/HGBvSEDaKjwAAAABJRU5ErkJggg==",
        "hand-metal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVuOsj77RnmwOKj/0HX8Dr+PlAAAACXBIWXMAAC4jAAAuIwF4pT92AAABV0lEQVQoz63Tv0vDQBQH8KfF2LQU7KRO9R+QKA4KDmbTQWgHQRQ07lbS1cUf6FKXBgdHEcG94KKD6H9QF3FxcHMspq0FDX59uSSXX+LkW/L43Lt3l8uF6B/iubqZsoEWsJPEFwC9JO4zoinS/NuJjybqC3h1s4IBLyECqIQpN1N4yncE5285a7uNLkIEdokMzGk4iKJ9s9eC1UAtiiKC7h5+mCls40FJYRkTCuyjFA6iq/6GlFyoEsPRVU5P0czgS+KTWFO9o0JVl2gI9EOzBWbF7h59vFoXmEHnGpgMT7zE767gkw+5G2IDOlf2aSiKZT467qnT8kaIJkYoPpcoB8ciunRLwxhGxx3SYqX3eHcfXFqTpmrYIq+0L/EsuBVcuuZbXvbiUqfuZXyBKv44lzorh8XiMX+7nhV0NyAjXDOrBbYd2d25p8507IrmxhZnZpfG//gFfgBoXALYc/Br7AAAAABJRU5ErkJggg==",
        "hand-coins": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAThEg4aq9n/hg0jaPd+5/2i7ZAAAACXBIWXMAAC4jAAAuIwF4pT92AAABkklEQVQoz4WTPSwDYRzG/1RV1UcbUycXEYPFSURsRO2dOrcxMbWRGKVEYiE5FhGDJpoQ09VoEFYxMIiOxGIQQVybapp7/N9737t+IJ6hvfz6fjzP0/8R/aFQcaXQynxpoKS3wAmwYi3QFLDazILA4i6w3QQ7USJKItUE+/BJNI3HJtiFd6J+rBK13x9dK9iBD6JBzBAd8IVLEgZg6b44MtQrXJRVHmBjASjQhYC4lfRGPNeEg9dTE08S+gXMEBkI07C4wNE+cMIVwCLqQcntZnyAPAg77Lk9X06I7VN80pfLAs7NtTODP21NwSRcPb+5rvwes7WccMJqT8PaiURFsbP0oOAIkOevMZEyaMhqeWFVk9EylIPlXDQKHNKkDMutbArnQ6ZY6DRwySdW2HzImAPmZS01kWhN2S7zKbz9WOefxEKn2lRDsBcVpuKNRxK2LKnbGQ9fJBKJ3tUnhePobXGZ0tLrB8X2VPS812UWtmJbGjWWWUmwrrSGIclKy9QyY1zZD5neP9sgP9Z/eReKBfpP368jEe9AeB7LAAAAAElFTkSuQmCC",
        "badge": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAX+ofncIOUdmBerOO9UFXXNe9AAAACXBIWXMAAC4jAAAuIwF4pT92AAAA+ElEQVQoz2NgwAf4lng9QBdj7P///4cAmqD/fyD4gizCJrP1PxhEH0yAC04C8v86itwHUpowsVSQomYGBgsQHQYVjAeyPxkwMDDrAxlfIWKcQE3lwiCWYTnQoAVgwaT/X+HGs8X/VwMz5KE0VMVHMH3+/wSEIOf/P2B6//8ChCD7/99Qy1EEwdaz/P+P5GfG//8dwPaA3AgDQLd+B1L9IM8ggMX/H8Bw/P/XAFmQ+f7/B0A3fEEPxAVAez6iCsoDbcIqiFU7VouwOgm747F6E2uAYA86rIGMNTqwRhwXtijGmhiwJxuGRYgEpoU/KWJNtLiSN9aMgAIAMZfD37uCPWsAAAAASUVORK5CYII=",
        "badge-plus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA7BZ+krpinwcjx1DZW0FJlMz8AAAACXBIWXMAAC4jAAAuIwF4pT92AAABEUlEQVQoz2NgwAf4TJwfoIvxnv///88FVDGO+v9A8L0BWehK1H8wWOqLEDYE8j+WpcsDKWGYmCpI0UkGhjkgOgiqOR6kcAIDAydI6VeIIDNQ0+4kEEttN9AgA7Bg4/+vCjCTmOL/S4AZ9/8LIRyi+P8vmPaH6FBxgpj1BSwY/38DiFr/C0RyQ2ziWA8R/P8fIvgL5H72//8TEIJs//8XAKn8/x8VEIJM8mCbzoM8AxcEeusPMBzBnkEIcv7//wDiBqb1kFD6BTSoHuhC9v/fGBhY/kOBA8gOB+yCWLVjtQirk7A7Hqs3sQYI1qDDHshYowNrxGGNYgZsiQFrssGewLAnRayJFkfyBkagefEDvDkFAKalBElKItQ1AAAAAElFTkSuQmCC",
        "badge-alert": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA6R9dfp66DlCR2cj1QGYpXiBvAAAACXBIWXMAAC4jAAAuIwF4pT92AAABF0lEQVQoz32Tvw/BUBDHX5SwdJOwVWJiEptJDXaDmdFgwGJmMwp/gMQ/0M3qT2j/CbNIQ6KanHs/+8hxQ+/66Xvvvnfvytg/c/vD6Js5AUDS+oJjQLvbpNiZgrDTfm5gD9/T0SVEV9ZsyRcdGWtyP1FwhvGtxljOw+AhWR43bdo8qm/wIF/ABTzM8cUZVETQVV6tiIU/yB2NnTzrqfKsuDu/+LOkMp0lBJBQfCsAtDLoAAxEHq5RQ9TKMwW8GAOxrAT7CGnNhrkQIqNBQ2yij3niT3iFbQa9Wwbzut/rarbdJFImEhlJyoQkI96NLPG6zMPTKlM3JEythtCtI5tMXgd5ceQVk8NAjw05YPQokkP7a7zJH+HD3r313m7TmPaQAAAAAElFTkSuQmCC",
        "badge-dollar-sign": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAUpnifmAjB7rwFarNQm+H6q4VAAAACXBIWXMAAC4jAAAuIwF4pT92AAABb0lEQVQoz42TMUvDUBDHL6VtoJLSIDp3sJNDEZxcIjqok7WjixXXIhlc/AoiZBEcWxDB2TWgixQ3+xE6uTjZKLRU+Ht37zW1EsQb3vF+effuf/cuRH+Zt7XS/82cAEgq88ytg20Y/kTNS6g912Z4j/fjWrPD7mrK7uRQj6gt/sIGR3KwRVSUoyMD88C6f0iLa3TrbwObCs8x6rILEl5KEa4VHmFDHCDrDT4V1iXidBWI4we+a6gwQoXOjE4MHJPJfWG4b2HVwZfoXwAaRcvQL/AHzZN0y0gOAN9fplIH7yKFi8lxTpOdTsDSPCkmj0loIZfVNxo8vXD8FFqFOVUbmTw9zVG1sG3gyEJTgrvbMZJMuCYytbuPvNdEKsk2RCJVkoqnY98HlgIMrHgp05uW2bJlSkNyln2QbYi0rmzhDsNJ2uS3OAbuXyltcuZzZD5c5hNTOgzBbBgyxyZ7wLJHcTq0k3B+lAsy3o3//Ahz9g3smD7zyjsshwAAAABJRU5ErkJggg==",
        "badge-percent": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAUV/pfhW60eOfByOS8kEbUmfBAAAACXBIWXMAAC4jAAAuIwF4pT92AAABR0lEQVQoz31Tu0oDURCdDQZMAmK+INtYCEIsYmMTIY2CQlDwD8RyOxuLWCjYRcQ+gj+QLq2IvZ+Q/QUNZBUMx5nJ3F01Q26xM/fsPM48LtGys3b4mv7HSj0gi/9i1QH4fD3+hrbOoefipYCP+D673xyzaAXsVIwuiUYiz8w5YX0yJKq1WZnOwRXgur4h2nF9H9hT8AnTbohUTrCrShM3BZETfKh8Mw+L9a0ywXoBRvNM1R6D0S3/kE+ETPhXgJhWsU3UwBWVgDvNM+kqGIHBchvvDPalGPFsQIKPkHEfMRtaCmVTGyPNOYih9nPADCvG1gwlx3MOBkMFzT03VHdLlBtqIqMEpqdlKaVAnjlKBUbeymRVQCvTbYjbOr/JTewsjsMdHI+4FUbcCSMmbxnctSHqOAvmr6K7tLLefeAzXngIBw/p0pfyAzj57/yH93K5AAAAAElFTkSuQmCC",
        "sticker": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA2R/7oAtK8z3AcCRTZIg68s0pAAAACXBIWXMAAC4jAAAuIwF4pT92AAAA80lEQVQoz2NgoBQwOdr/hwKpAJjg8f8IIARTWI8k+HEDRJDl/39MpYz//0L18IOUKoCZzP8/wAW/wJTyIwl+8IeaiiLIAlWKIsgAVBqAIQhUugBFkB3iKgEUQU6I4AcUQQ57LIIMnfVYBBGOwS2oBg5I1mxkQQ57UZBg4OcGJEGW/99Agvn/HZAEuf5bgwSVgb5BMnNJA9ihXqi2syZBbUMWDPx8gAdsG7Jg/v+f88G2IQsqgzxohCbIBvT25wR0b+60/z8D0+8RrUh+Z0YPEAOUxAAG98HRgZpsgMABPYEBwXcF9KQIBDXoiRboVhEFinMBADRHDrMdCdhoAAAAAElFTkSuQmCC",
        "smile-plus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAE3PKppLeCPNWSGMguysO/hvhAAAACXBIWXMAAC4jAAAuIwF4pT92AAABm0lEQVQoz32Tu0sDQRDGN/EREgWPiGCZVOIDooWdkKABSxWTOtpooySoWCgWtoJcECwEIUFsbFTSpEwaxb9A7dJbSS4eJxI+Z3bvlSuyxdzej92b75uZE6LPCl3l8kl63ic8Fk8DMIQY1dsum9DBSxNRdBw2ohid9GBkjcjidK3uh+OAyUlELLsCM7ssD6ZhqZxv8ivgl0FgSV15UjBD2wa6moLHkllVkq1j28n4cA3j5pZ2Q7CarmAn+yQ8Ey5MYZfE7FRliNkwzRKGsSVDpHghy8OWxRi+VThpCnqNsWUPCnFoaCKMH9oNYN4OJDtBijh5KK/ZgRKvk8m/3h40JPwNwox93bf4ukrkWwVKJCUdXco6hT5X2UxZia9gj+ErfV+ZYZsVWHNCvOgEw9JMimyfUW333yl8UAHaTukKqhGdEp05d4ocLTIzyzQipMhpx2kL6Na53ZYm3MZFvh5LdKJlu/ZazKJkg+lMC9aUYgc6uqXA2MQp3ULPgM3WNpWo3lHk6XgWwaGFteGvlxxvGMnAj3CXy89o/X6Vf7AyArDsCqUfAAAAAElFTkSuQmCC",
        "frown": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAHA1qyPKOWanXmXvlvkeFc7XbAAAACXBIWXMAAC4jAAAuIwF4pT92AAABTUlEQVQoz2NgwAMYq1d0bRdAFZOe/x8Ifm5EFpP6DwULEWLM8TDBrwYwMaZ+IPeaeXEukPqhABVUAZpmBGIoA012gir0h+sCmvMFopTj/39HmEki//83gBn2//8qwI2///8z2NnxMHMg5n8FeYELQsF8Fv9/AZCSh2iAAfv/H4Hk/v8TGBj4zjyAEpz/fwMF5/8Huofn/wEowfz/J9CQ//+BdvP//wAlmP7/F2Bg//+XAVmQwf9/AQP3/29AFst/ByjBkP9/A9BFIMsZ0wSgBND6BUBPfkcN73qgR7EKcqG6HaIdYhESAFkEcRIDU8XRmHZwYIGcBHE8Qw0oho4zQB0P8SYbJN4SoN6EBAgrRDAAFiDgoGP5Hyaklwrykf3/QFggw30EDWSs0YE14rBHMdbEgDXZQBKYm3lxCnICw5oUEYn260JCyRt7RkAFALMW7WXqkmhGAAAAAElFTkSuQmCC",
        "meh": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAG2rGqQ70VNaae4/lW0jKIPX2AAAACXBIWXMAAC4jAAAuIwF4pT92AAABP0lEQVQoz31TvS4EURS+O2wYkTWJhNDYglKWQqVY2WhUhEbrCYZKovIGOxIPQKVUKBU8gMoL2EcQK5MNkc937zmHGbnxFWfufHPPOd/5Gef+QePscucmq3OLfRCj6yq3kCOgvPjlEuXIto1r7vJtc/X5juz7npIHjLbiD/uMvKEXuz9ejDOUq+PAukWaBbbCoWNfxestyM4tjsQvfQmpPKyyHAUfS+Jg6OCI9hbnzrWeBmom8UGyD+qZxqOaBCMGQcncM3hV0wQyN4Ghq5Kui2M3hU+exrCmxj3giop88sZ9pobpCxb5Ve/3CwuNkmldu7hLogp8IpFUgZck4udPA05UfCizZdMcSJmhIalNs9CGzDF9YmRbWxeavLwd0LMm18dxqHOIDS4+4ugyRNcmLBj+Llh0FeNLG1/v+I9QxzeW2PC+w6c4JQAAAABJRU5ErkJggg==",
        "angry": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAag3IUhrylNiie7Q7IeXPdoD0AAAACXBIWXMAAC4jAAAuIwF4pT92AAABfUlEQVQoz4VTPUsDQRCdxMQYTTSIfU70B4iFVpJoKYIBC9FGQaxEEpAUVtpbXDobCwutk0osBFPYiBECgpWFv0CU6Hma4jmzH0nOjziwO3uPnTezb+aIulh0fvfwJBfEVl2w+aed2AqMFdtYKG9BL2Wx8CV/To/M7rBrOgZcYrZhOYwy86S5mGlFMU9DXx0AZizTHVBRh3SbSOhfVNl5yyM2Bk+eEIdXb4PJPArs1nSAtTTeeC9jvxPswyfvLlI0fquRhzkKwec8gBN2sVElSkzBd8JAjiJo8IIEldllKcOrH++UFC1SIdnrtIdjiknya5akFGc5jiR9gct85QxDQDUBPPNxESUDDmKb6B6PBlThFHnKmk2FS6KASSIpKWBSkhSvRLta0F6KV89kvjNgSyjVM7UgUekdmjkriJKuR3d4QpJvMhgTkXuBg3Ng3Yqs2hHDBdENf5t26MbV5FRrNe57i0t/DwPz/BybwIB9ON1GkWjZYsX/xvv3HyFoX5FDCuPjzaarAAAAAElFTkSuQmCC",
        "annoyed": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAbByp9lSXywvXexHBW0DGuROiAAAACXBIWXMAAC4jAAAuIwF4pT92AAABQklEQVQoz31TvUoDQRCeUzyMgXCQUiQpNIKVIWAr+AIrQppUh2kFwUqwSDpb3yAiWKuVb2AbfALzCuKhRBI+Z2d3c3sw+BVze9/tzHzzc0T/YG0wPHpsV7mDCRjzh5jrGAiK85JLPMdsFrjNY35723m/4G9fY0++crRte3jhyDf+4mjlxXF+3NV14CpE2gcO5dDCYrwKP8WnyDa4LoXcorAlpO4RKjPI+bHrHAJaOGH7hLuYrOGX7QSsZ69/5k2COQdB8UwNg2ImhuoGbdrAwiYDcjFEU5zSFr6tD5CJIbrEPV+yyZu9rjecPucil9V+f3ChKplWtTt3SRTDJhJJMawkEc/FCLiiOli8lNkI05y5MqUhaZhm7htiW5cEMvOtkyY3e4JuaLI6DnVw+ojVZVDXplwwRAumrqK+tPp66z9CFX/2ePTkdX5ZuQAAAABJRU5ErkJggg==",
        "drama": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMA84wfy17jSnEHEao1nbN0XrcDAAAACXBIWXMAAC4jAAAuIwF4pT92AAABvUlEQVQoz32TP0jDQBTGH2klxrZSBAdBSQeRbkYHB0GtozpEhYKC0E1xars4Wq2KY4uDCjq0OOhYHHWwgrvOgrSTg1u1pkLVz3eXxP4ZehCS+7139757+Y6o8zhffrl9Ca+1sG0dcvQZDTYNdwz+sx7zH1pZFwZ4cn0QjaZfgUUX5vFbtL9GEXLhIzadrxgKLkyh4JkN0dZGKywr+Ka4xfDJYVcmIu1wnIUHneUZp9CUkBckt/qOeJ3qzfBO6vTwYaxdfJC6p0WzZEIITgLVVS9qFKsMo6DpyBGpOqxF6sU7lcQmflicOAbcEM2gymKAQjfqDE18SfHIqXG8Z71iqoIlTNKxaM7JocFLPogUTlcqCa2EiCOzTFyhxtEIP5+y2bqQGeCyeY767I4rsFhRFyqGumB4RiAbkZJltbjYhO5ZDk/9ut3smNisRx7/mZYgD0leXs9bAczXZbroh445jnxdJOUPdv5aRijlgCfOrN9poE+EV1jIGTBkNMzxI02hOG85JoA3u2St4S0WZyWkIQaaXMip9SJppjxGs+Wq4X0g0WzYI9uE9VZrP0g432b4bZGYa78Gl+mw0fGe/AE7WhlaG7xqJAAAAABJRU5ErkJggg==",
        "venetian-mask": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAU4sa9q3hRpxkCcs3w3XU42gOAAAACXBIWXMAAC4jAAAuIwF4pT92AAABQ0lEQVQoz9WSMS/FUBTHT5VUnpKOBglRERavaSQGizBgqs1gaGITQ5tgMT1iRgwGC5tNJMKqPoDEBxBPTBaDl7ZhePk797SvHv0CnOHe//3l9Jz/ub1E/yUqbx6wvnPGqv8GiJ9Y0TQkFhx9L1NXDOuZxOxILppEBkoRUgcSLjI1qk6rG1zYxzN14V36HQNrIgaxVEDdT5wSJDOiH9DdtTKgjdkFrCMVqgXspwV5pE8FT3mgAlbZDnfReWsI7OYk88hDjVjG4xGn19h8Q1rOEHWKkSqGSEPKqgcPRL24ZBnAooqHQy437ORLH2Ie+wDz7de7iQ9eJwH7m7nAnHLMRq4nthU5f1nhg5VbZtPLRFueUovyhRHI1T7ey5aGWZ2LW8mVvOZJq7p+9yrZ6f6A0+7E9IEk+v37jSAOy4/Ctf/I6/wCT2bXmCrm64oAAAAASUVORK5CYII=",
        "glasses": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAn/ZfzCAK4UGGsUwub21rmbu3AAAACXBIWXMAAC4jAAAuIwF4pT92AAABJUlEQVQoz8WQPU7DQBCFN/w4CaKIBEJKZRpoDScAitAuQkhUKAEhQUkDbbaiTk4AN+AEKNyDgooD2FlkARKP+Vl7fYNMM5+edmfeG2MWXxdTx63T/4zaJbDD/RTFVqUlFvhlmAF+FMQ1AA8MNwS9IM7g3+VB8mr1C5XFcTXpGl5hHXirxJpb+IlGXsLQq3qOzN+V/oG7KLbxJ32Mo75TqTPdRClA5lDuMS6PmV2wDuRkNEkFn0kcQvH2saX0JSaKjf0MHrBKbDDDvTFn+mhgzDkK2UMZVjPWihPJ5ExX86TwFrlmmlDIOeMTtpfwzXRAQWvxcCWKXf2UYhKJFvF4WuQicfQBWyqbRDPE8rxJJoTrNSmcIR4kH1UHi6dT4tPGI1e0wPoHhevVQCokVBkAAAAASUVORK5CYII=",
        "shirt": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar2KH4O1b4+4BubjmM1H8pwAAAACXBIWXMAAC4jAAAuIwF4pT92AAABKElEQVQoz2NgwAlYYiaAKM6jDggx1/r/1iB68//vITBl4f////8IYskDGaVgxdz6QOb/ryBmPIj1aQOQlQ5i/f8FElwPZpYBWef//7d4Yv//AAMDz//Pfs3///9hYGCz/9+XwHD//49pmf3//zKwvfj/OYGBBawTYgZY5/r/DkDB7yAXgI37BbK5HijI9v8zyI5NIEFtEMv+fwJEORDMKTY/CXY12Lj+/wLIPmb8/wNI3v8fgCzICnQCA8P7/42CE2BCnIIS//8B6flAG/7CBO8DOT+BNBeQ/gwTtAdyFoB0gBgwQZACsFlblZAFlaLhTAYM1qgguiA4VkGADRHcwAhVFAQDIXBUQkD8fzj4ChdkRwgWwAW5+2FiPzYgUgBnkBIYqE7AnVkAvrntrE3TFSEAAAAASUVORK5CYII=",
        "watch": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAcdVn9RqMsioCmg1S5jxjwr99AAAACXBIWXMAAC4jAAAuIwF4pT92AAABOElEQVQoz32TsUrDUBSG/1oq1UooRRBdqujiZKHgJoGCrsns0oAPUMSho91dgk9Q104ODo4+QEF9guYVGmPtUPm9uW3Sc7D0TOG7XM7/3XMCrKnyQbf75Gu21aGpKw03aauqYHsOLxXs8Hg4vOBYwXu+AUX+KDhiD3D4K1mJyd5J69bjs4A7XFT0P5HOtJHBQwHfyaOH1xo5E308jkPjWmey1N8mG3AiE5R9IfllpCaAy+8cujwFvAR4TE9zSROFBApC9CyVTGGZcQ6tHrmPChMNPca+hPa6GUggr9tGxRED2chGwnXLl5Ha2XddhLeagNZc+SArn275yB8CFjLYF9DJYEPACmlGfGenDyEa2emHem2q6fRjtTYuP5vNGicKvsz7TBVcZAr0Ku/a9Q41LJ0PBje9db/KHwsu3CBMksuHAAAAAElFTkSuQmCC",
        "bell-dot": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAqlXn1TQeDPXBRJqBYmtBsu1jAAAACXBIWXMAAC4jAAAuIwF4pT92AAABWElEQVQoz52SsUoDQRCGJ8a7eMYL+gQnYiE2WoiWEX2AyyOcpBPEgI2dooUIgpY2QrAQrOIDiAYrIYVpfQYLCZ6aaPB3d2f3bnNCCv/idu7b2Zv5d45omLZa00RO67ZisWvgndwA6EQJ2wDwQ1XxxLJhTlm9hRLGBoqU3kPkAxfPQJtZIURPFPDQIQpwxrAE3Igljw+ibSwy3JEpRGP4JNrDPsMFHJHK/CJqmMx7NOVSRBy5ofqSUAjlwwGOzwHtqYyaPiH0rdsEeM1JOKnbRFfvzgJrOnTxZqxtXiXOU7+pRrj3QRXRN2HpsK6jUemEtYtVHTXYJUOzH5reZKe65kTiTDlV10CvdvFAjIo3V1JY5WM5dK1ZO6eqQB7xlKVQXbKHjOTg/CxUI34cZCd8nZczluZr9A85621/qZKBHvpP5i+yoO7Q1riE9exH54CDP5UKL3fDO/wF5anThfHkqmUAAAAASUVORK5CYII=",
        "rss": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMATgq9pjH6IOxB22mOznvYxmojAAAACXBIWXMAAC4jAAAuIwF4pT92AAABOUlEQVQoz7WSq07EQBiFe1nYcAkBjaAkCILCIEBQAQmy+warCEEVDMGQJUEQVGsIEsILrEFhlpCgcLwACF6ApTTl0hxmzrS7047eX0ynJ5kz5/v/sayRlDN36RniCpBtxjVxAaKyp6p4BNZ6RZzY2gilulZzaN5FQPpYv23RB/KDujom1Asjmd1FOmuoS8CHidZDGpsGIc4HObefWyVb7g2JfhTkFPCgs+9wG2B32CWB86a2n2U/598FZCLdbCCuQL7IjY9VLU2ERH7b+NIyngDS1cWfPqhX7NE003GOed6J0NIZwd+ALoPySdMrr78/iwl2I9YOTqlNg3DLTDOOPsUOCNfAr1gni6DXCGSOGUZ08W0pCuTsW0JRjcQFD9oUG4XY9FMZxunuyzGEt8XIr1Sr+BYOvdE8+H8KwpswzeyuTgAAAABJRU5ErkJggg==",
        "newspaper": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoBAMAAAB+0KVeAAAAMFBMVEVMaXH////////////////////////////////////////////////////////////6w4mEAAAAD3RSTlMAVar4hSMLn8LYSm475WL9MjJwAAAACXBIWXMAAC4jAAAuIwF4pT92AAABCUlEQVQoz2NgwAm4nJRgQH0rVIy1/z8CfHaACGb+RwZfIIL+KIKfA8CC/f8VBWFAbv7/DWBB+/8JCEvf/y8A0///I7lE/r8CXHAn2DyLA8iCLFBb/iALxkMFfyALroe5B1kQyoSx2DzsMQUjQbqAzEaQ02GC4MBgOA818y9YkAvMZsiFCn4HC7L8/5QAFOSyhwhOAwsy/f8I9lEIOIirE1AEUfyOT5CnCBJFrsiCwSh+hwqi+h0qmAmPNSRBtoWQKDpAnpNYQN78uwBVEBJKF4gQxKod1SL2///YgP5ATTbc/38++v9TEJHA7gMTGKv9fzQASor+6IKgRMuCphSSvKOLlJAAPCOgAwAVD2vaUayVMQAAAABJRU5ErkJggg=="
    };
    var ICON_NAMES = Object.keys(ICONS);

    // Presets
    var PRESETS = [
        { id: "p_official", text: "OFFICIAL", bg: "#5865f2", fg: "#ffffff", iconType: "check" },
        { id: "p_bot", text: "BOT", bg: "#5865f2", fg: "#ffffff", iconType: "none" },
        { id: "p_app", text: "APP", bg: "#5865f2", fg: "#ffffff", iconType: "check" },
        { id: "p_system", text: "SYSTEM", bg: "#5865f2", fg: "#ffffff", iconType: "check" },
        { id: "p_owner", text: "OWNER", bg: "#f0b232", fg: "#1e1f22", iconType: "lib", icon: "crown" },
        { id: "p_admin", text: "ADMIN", bg: "#da373c", fg: "#ffffff", iconType: "lib", icon: "shield" },
        { id: "p_mod", text: "MOD", bg: "#23a55a", fg: "#ffffff", iconType: "lib", icon: "hammer" },
        { id: "p_support", text: "SUPPORT", bg: "#0ea5e9", fg: "#ffffff", iconType: "lib", icon: "headphones" },
        { id: "p_dev", text: "DEV", bg: "#111214", fg: "#ffffff", iconType: "lib", icon: "code", outline: true, outlineColor: "#5865f2" },
        { id: "p_partner", text: "PARTNER", bg: "#5865f2", fg: "#ffffff", iconType: "lib", icon: "handshake" },
        { id: "p_vip", text: "VIP", bg: "#7c3aed", fg: "#ffffff", iconType: "lib", icon: "gem" },
        { id: "p_endcord", text: "ENDCORD", bg: "#2b2d31", fg: "#ffffff", iconType: "lib", icon: "zap", outline: true, outlineColor: "#ffffff" },
    ];

    // ================================================================
    // Helpers
    // ================================================================

    function toast(text) {
        try { vd.ui.toasts.showToast(String(text)); } catch (e) { }
    }

    function errText(e) {
        return e && e.message ? String(e.message) : String(e);
    }

    function clone(x) {
        return x === undefined ? undefined : JSON.parse(JSON.stringify(x));
    }

    function alert(opts) {
        vd.ui.alerts.showConfirmationAlert(opts);
    }

    function store(name) {
        try { return metro.findByStoreName(name); } catch (e) { return null; }
    }

    function me() {
        var us = store("UserStore");
        return us && us.getCurrentUser ? us.getCurrentUser() : null;
    }

    function myId() {
        var u = me();
        return u ? String(u.id) : "";
    }

    function myName() {
        var u = me();
        return u ? (u.globalName || u.global_name || u.username || "You") : "You";
    }

    function newId() {
        return "t" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    }

    function normHex(v, fallback) {
        if (typeof v !== "string") return fallback;
        var s = v.trim();
        if (s.charAt(0) !== "#") s = "#" + s;
        if (/^#[0-9a-fA-F]{3}$/.test(s)) s = "#" + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2) + s.charAt(3) + s.charAt(3);
        return HEX.test(s) ? s.toLowerCase() : fallback;
    }

    function cleanTag(t) {
        t = t || {};
        var type = t.iconType;
        if (type === "symbol") type = "lib";
        if (["none", "check", "lib", "img"].indexOf(type) === -1) type = "none";
        var out = {
            id: typeof t.id === "string" && t.id ? t.id : newId(),
            text: String(t.text || "TAG").slice(0, MAX_TEXT),
            bg: normHex(t.bg, "#5865f2"),
            fg: normHex(t.fg, "#ffffff"),
            outline: !!t.outline,
            outlineColor: normHex(t.outlineColor, "#ffffff"),
            iconType: type,
            icon: typeof t.icon === "string" && ICONS[t.icon] ? t.icon : "badge-check",
            img: typeof t.img === "string" && t.img.indexOf("data:image/") === 0 ? t.img : "",
            link: typeof t.link === "string" && /^https:\/\/\S+$/.test(t.link) ? t.link : "",
        };
        if (t.preset) out.preset = String(t.preset);
        if (out.iconType === "img" && !out.img && !out.link) out.iconType = "none";
        return out;
    }

    function processColor(hex) {
        try {
            var v = RN.processColor(hex);
            return v === null || v === undefined ? undefined : v;
        } catch (e) { return undefined; }
    }

    // ================================================================
    // State
    // ================================================================

    var SAVED = {};        // own saved tags  { id: tag }
    var ACTIVE = "";       // id of the worn tag
    var TAGS = {};         // tags of all Endcord users  { discordId: publicTag }
    var IMGS = {};         // loaded pictures of other users  { discordId: dataUri | "" }
    var imgLoading = {};
    var SYNC = { ok: false, text: "not connected yet", last: 0, users: 0 };
    var DIAG = {};
    var PROFILE = { candidates: [], hits: {}, seen: {} };

    function loadLocal() {
        try { SAVED = S.saved ? clone(S.saved) : {}; } catch (e) { SAVED = {}; }
        try { ACTIVE = typeof S.active === "string" ? S.active : ""; } catch (e) { ACTIVE = ""; }
        try { TAGS = S.cacheTags ? clone(S.cacheTags) : {}; } catch (e) { TAGS = {}; }
        Object.keys(SAVED).forEach(function (k) { SAVED[k] = cleanTag(SAVED[k]); });
        if (ACTIVE && !SAVED[ACTIVE]) ACTIVE = "";
    }

    function saveLocal() {
        try {
            S.saved = clone(SAVED);
            S.active = ACTIVE;
            S.cacheTags = clone(TAGS);
        } catch (e) { }
    }

    var listeners = [];

    function subscribe(fn) {
        listeners.push(fn);
        return function () { var i = listeners.indexOf(fn); if (i !== -1) listeners.splice(i, 1); };
    }

    function changed() {
        listeners.slice().forEach(function (fn) { try { fn(); } catch (e) { } });
    }

    function useUpdates() {
        var st = React.useState(0);
        React.useEffect(function () { return subscribe(function () { st[1](function (x) { return x + 1; }); }); }, []);
    }

    // ================================================================
    // Server connection (Firebase REST with anonymous sign-in)
    // ================================================================

    function serverReady() {
        return SERVER.databaseURL.indexOf("https://") === 0 && SERVER.apiKey.indexOf("%%") === -1;
    }

    var token = null, tokenUntil = 0, tokenUid = "";

    function postJson(url, body, form) {
        return fetch(url, {
            method: "POST",
            headers: { "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json" },
            body: form ? body : JSON.stringify(body),
        }).then(function (r) { return r.json(); });
    }

    function signIn() {
        if (token && Date.now() < tokenUntil) return Promise.resolve(token);
        var refresh = S.fbRefresh;
        var p = refresh
            ? postJson("https://securetoken.googleapis.com/v1/token?key=" + SERVER.apiKey,
                "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refresh), true)
                .then(function (j) {
                    if (!j || !j.id_token) throw new Error("refresh");
                    return { idToken: j.id_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, uid: j.user_id };
                })
            : Promise.reject(new Error("new"));
        return p.catch(function () {
            return postJson("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + SERVER.apiKey, { returnSecureToken: true })
                .then(function (j) {
                    if (!j || !j.idToken) throw new Error(j && j.error ? j.error.message : "sign-in failed");
                    return { idToken: j.idToken, refreshToken: j.refreshToken, expiresIn: j.expiresIn, uid: j.localId };
                });
        }).then(function (a) {
            token = a.idToken;
            tokenUid = a.uid || "";
            tokenUntil = Date.now() + (Number(a.expiresIn) || 3600) * 1000 - 60000;
            try { S.fbRefresh = a.refreshToken; } catch (e) { }
            return token;
        });
    }

    function db(method, path, body) {
        if (!serverReady()) return Promise.reject(new Error("Server not set up"));
        return signIn().then(function (t) {
            var url = SERVER.databaseURL.replace(/\/$/, "") + "/" + path + ".json?auth=" + encodeURIComponent(t);
            var opts = { method: method, headers: { "Content-Type": "application/json" } };
            if (body !== undefined) opts.body = JSON.stringify(body);
            return fetch(url, opts);
        }).then(function (r) {
            if (!r.ok) {
                return r.text().then(function (txt) {
                    var e = new Error(r.status === 401 || /denied/i.test(txt)
                        ? "Permission denied"
                        : "Server " + r.status + (txt ? ": " + txt.slice(0, 120) : ""));
                    e.denied = r.status === 401 || /denied/i.test(txt);
                    throw e;
                });
            }
            return r.json();
        });
    }

    function fail(e) {
        SYNC.ok = false;
        SYNC.text = e && e.denied
            ? "Your tag slot belongs to another device. Restore your backup key in Status."
            : errText(e);
        changed();
    }

    function publicTag(tag) {
        var t = cleanTag(tag);
        return {
            text: t.text, bg: t.bg, fg: t.fg, outline: t.outline, outlineColor: t.outlineColor,
            iconType: t.iconType, icon: t.iconType === "lib" ? t.icon : "", link: t.link,
            imgRef: t.iconType === "img" && !!t.img && !t.link, uid: tokenUid, updated: Date.now(),
        };
    }

    // Upload own tag (own Discord id only)
    function pushOwn() {
        var id = myId();
        if (!SNOWFLAKE.test(id) || !serverReady()) return Promise.resolve();
        var tag = ACTIVE ? SAVED[ACTIVE] : null;
        return signIn().then(function () {
            if (!tag) {
                delete TAGS[id];
                // deletes icons/<discordId> and tags/<discordId>
                return db("DELETE", "icons/" + id).then(function () { return db("DELETE", "tags/" + id); });
            }
            var pub = publicTag(tag);
            TAGS[id] = pub;
            if (pub.imgRef) IMGS[id] = tag.img;
            // writes tags/<discordId>, then icons/<discordId>
            return db("PUT", "tags/" + id, pub).then(function () {
                return pub.imgRef ? db("PUT", "icons/" + id, { uid: tokenUid, data: tag.img }) : db("DELETE", "icons/" + id);
            });
        }).then(function () {
            // writes users/<uid>/active
            return db("PUT", "users/" + tokenUid + "/active", ACTIVE || null);
        }).then(function () {
            SYNC.ok = true; SYNC.text = "connected"; changed();
        }).catch(function (e) {
            fail(e);
            toast("Long Tags: upload failed");
        });
    }

    function pushSaved() {
        if (!serverReady()) return Promise.resolve();
        // writes users/<uid>/saved
        return signIn().then(function () {
            return db("PUT", "users/" + tokenUid + "/saved", Object.keys(SAVED).length ? SAVED : null);
        }).catch(fail);
    }

    function pullAll() {
        if (!serverReady()) { SYNC.text = "Server not set up yet"; changed(); return Promise.resolve(); }
        // reads tags
        return db("GET", "tags").then(function (data) {
            var next = {};
            if (data && typeof data === "object") {
                Object.keys(data).forEach(function (k) {
                    if (SNOWFLAKE.test(k) && data[k] && typeof data[k] === "object") next[k] = data[k];
                });
            }
            Object.keys(IMGS).forEach(function (k) {
                if (!next[k] || !next[k].imgRef || (TAGS[k] && TAGS[k].updated !== next[k].updated)) delete IMGS[k];
            });
            TAGS = next;
            SYNC.ok = true; SYNC.text = "connected"; SYNC.last = Date.now(); SYNC.users = Object.keys(next).length;
            saveLocal();
            changed();
            redraw();
        }).catch(fail);
    }

    // Own saved tags from the server (e.g. new phone with backup key)
    function pullMine() {
        if (!serverReady()) return Promise.resolve();
        return signIn().then(function () {
            // reads users/<uid>
            return db("GET", "users/" + tokenUid);
        }).then(function (data) {
            if (!data || typeof data !== "object") {
                if (Object.keys(SAVED).length) pushSaved();
                return;
            }
            var remote = data.saved && typeof data.saved === "object" ? data.saved : {};
            Object.keys(remote).forEach(function (k) { if (!SAVED[k]) SAVED[k] = cleanTag(remote[k]); });
            if (!ACTIVE && typeof data.active === "string" && SAVED[data.active]) ACTIVE = data.active;
            saveLocal();
            changed();
        }).catch(function () { });
    }

    function loadImg(id) {
        if (imgLoading[id] || IMGS[id] !== undefined) return;
        imgLoading[id] = true;
        // reads icons/<discordId>
        db("GET", "icons/" + id).then(function (d) {
            var data = d && typeof d.data === "string" ? d.data : "";
            IMGS[id] = data.indexOf("data:image/") === 0 ? data : "";
            imgLoading[id] = false;
            changed();
            redraw();
        }).catch(function () { imgLoading[id] = false; });
    }

    function iconUri(tag, ownerId) {
        if (!tag) return "";
        if (tag.iconType === "check") return ICONS["check"] || "";
        if (tag.iconType === "lib") return ICONS[tag.icon] || "";
        if (tag.iconType !== "img") return "";
        if (tag.link) return tag.link;
        if (tag.img) return tag.img;
        if (tag.imgRef && ownerId) {
            if (IMGS[ownerId] === undefined) loadImg(ownerId);
            return IMGS[ownerId] || "";
        }
        return "";
    }

    function tagFor(userId) {
        var id = String(userId || "");
        if (!id) return null;
        if (id === myId()) return ACTIVE && SAVED[ACTIVE] ? SAVED[ACTIVE] : null;
        return TAGS[id] || null;
    }

    // ================================================================
    // Chat (native message rows)
    // ================================================================

    var unpatches = [];
    var iconCache = {};

    function setColor(row, key, hex) {
        var native = processColor(hex);
        if (typeof row[key] === "string") row[key] = hex;
        else if (native !== undefined) row[key] = native;
    }

    function decorateRow(row, authorId) {
        var tag = tagFor(authorId);
        if (!tag) return;
        row.tagText = tag.text;
        setColor(row, "tagBackgroundColor", tag.bg);
        setColor(row, "tagTextColor", tag.fg);
        row.tagVerified = tag.iconType === "check";
        if (tag.iconType === "lib" || tag.iconType === "img") {
            // Discord can only draw pictures right before the tag, not inside it
            var uri = iconUri(tag, authorId);
            if (uri) {
                var key = uri.length + ":" + uri.slice(-40);
                if (!iconCache[key]) iconCache[key] = { source: uri, name: tag.text, alt: tag.text, size: 16 };
                row.roleIcon = iconCache[key];
            }
        }
    }

    function patchRows() {
        var RowManager = metro.findByName("RowManager");
        if (!RowManager || !RowManager.prototype || typeof RowManager.prototype.generate !== "function") {
            throw new Error("message rows not found");
        }
        unpatches.push(patcher.after("generate", RowManager.prototype, function (args, row) {
            try {
                var msg = args && args[0] && args[0].message;
                var author = msg && msg.author ? msg.author.id : null;
                if (!author || !row || !row.message) return;
                decorateRow(row.message, author);
            } catch (e) { }
        }));
    }

    function redraw() {
        try {
            var ms = store("MessageStore");
            if (ms && ms.emitChange) ms.emitChange();
        } catch (e) { }
    }

    // ================================================================
    // Tag as React element (lists, profile, menu)
    // ================================================================

    function TagView(p) {
        var tag = p.tag;
        if (!tag) return null;
        var s = p.scale || 1;
        var uri = iconUri(tag, p.ownerId);
        var tint = tag.iconType === "check" || tag.iconType === "lib";
        return h(View, {
            style: {
                flexDirection: "row", alignItems: "center", alignSelf: "center",
                backgroundColor: tag.bg, borderRadius: 4 * s,
                paddingHorizontal: 5 * s, height: 18 * s, marginLeft: p.noMargin ? 0 : 5 * s,
                borderWidth: tag.outline ? 1.5 * s : 0, borderColor: tag.outline ? tag.outlineColor : "transparent",
            },
        },
            uri ? h(Image, { source: { uri: uri }, resizeMode: "contain", style: { width: 12 * s, height: 12 * s, marginRight: 3 * s, tintColor: tint ? tag.fg : undefined } }) : null,
            h(Text, { style: { color: tag.fg, fontSize: 11 * s, fontWeight: "800", letterSpacing: 0.2 } }, tag.text));
    }

    // Member lists, friend lists and similar
    function patchUserRows() {
        var rows = [];
        try { rows = metro.findByTypeNameAll("UserRow") || []; } catch (e) { rows = []; }
        var count = 0;
        rows.forEach(function (row) {
            if (!row || typeof row.type !== "function") return;
            unpatches.push(patcher.after("type", row, function (args, element) {
                try {
                    var user = args[0] && args[0].user;
                    var label = element && element.props ? element.props.label : null;
                    if (!user || !React.isValidElement(label)) return;
                    var tag = tagFor(user.id);
                    if (!tag) return;
                    var kids = label.props ? label.props.children : null;
                    var list = Array.isArray(kids) ? kids.slice() : [kids];
                    if (list.some(function (c) { return React.isValidElement(c) && c.key === "long-tag"; })) return;
                    list.push(h(TagView, { key: "long-tag", tag: tag, ownerId: String(user.id) }));
                    return React.cloneElement(element, { label: React.cloneElement.apply(null, [label, undefined].concat(list)) });
                } catch (e) { }
            }));
            count++;
        });
        return count;
    }

    // ================================================================
    // Profile (profile card and full profile)
    // ================================================================

    function propUserId(p) {
        if (!p || typeof p !== "object") return "";
        var cands = [p.user, p.displayProfile, p.profile, p.userProfile, p.author];
        if (p.userId) return String(p.userId);
        for (var i = 0; i < cands.length; i++) {
            var c = cands[i];
            if (c && (c.id || c.userId)) return String(c.userId || c.id);
        }
        return "";
    }

    function namesOf(userId, p) {
        var out = [];
        var us = store("UserStore");
        var u = (p && p.user) || (us && us.getUser ? us.getUser(userId) : null);
        if (u) [u.globalName, u.global_name, u.username].forEach(function (n) { if (n) out.push(String(n)); });
        var gm = p && (p.guildMember || p.member);
        if (gm && gm.nick) out.push(String(gm.nick));
        if (p && typeof p.nickname === "string") out.push(p.nickname);
        if (p && typeof p.displayName === "string") out.push(p.displayName);
        return out;
    }

    function textOf(el) {
        var c = el && el.props ? el.props.children : null;
        if (typeof c === "string") return c;
        if (Array.isArray(c) && c.every(function (x) { return typeof x === "string" || typeof x === "number"; })) return c.join("");
        return null;
    }

    function typeName(t) {
        if (!t) return "";
        if (typeof t === "string") return t;
        return t.displayName || t.name || (t.type && t.type !== t ? typeName(t.type) : "") || (t.render ? typeName(t.render) : "") || "";
    }

    var NAME_EL = /(DisplayName|Username|Nickname|UserName|ProfileName|NameWith|^Name$)/;
    var NOT_NAME = /(Edit|Style|Button|Switch|Sheet|Plate|Tile|Input|Field|Form|Icon|Pronoun|Activity)/;

    function wrapTag(node, tag, ownerId) {
        return h(View, { key: "long-tag-profile", style: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" } },
            node, h(TagView, { tag: tag, ownerId: ownerId, scale: 1.2 }));
    }

    // Short outline of a rendered tree, shown in Status for bug reports
    function outline(node, depth, out) {
        if (out.length > 45 || depth > 7 || !node) return out;
        if (Array.isArray(node)) { node.forEach(function (n) { outline(n, depth, out); }); return out; }
        if (typeof node === "string") { out.push("'" + node.slice(0, 18) + "'"); return out; }
        if (!React.isValidElement(node)) return out;
        out.push(new Array(depth + 1).join(".") + (typeName(node.type) || "?"));
        outline(node.props ? node.props.children : null, depth + 1, out);
        return out;
    }

    // Finds the element with the name and puts the tag right behind it
    function injectAfterName(node, names, tag, ownerId, depth) {
        if (!node || depth > 14) return null;
        if (Array.isArray(node)) {
            for (var i = 0; i < node.length; i++) {
                var r = injectAfterName(node[i], names, tag, ownerId, depth + 1);
                if (r) { var copy = node.slice(); copy[i] = r; return copy; }
            }
            return null;
        }
        if (!React.isValidElement(node)) return null;
        if (node.key === "long-tag-profile") return null;
        var t = textOf(node);
        if (t !== null && names.indexOf(t.trim()) !== -1) return wrapTag(node, tag, ownerId);
        var tn = typeName(node.type);
        if (tn && NAME_EL.test(tn) && !NOT_NAME.test(tn)) return wrapTag(node, tag, ownerId);
        var kids = node.props ? node.props.children : null;
        if (kids === null || kids === undefined || typeof kids === "string") return null;
        var nk = injectAfterName(kids, names, tag, ownerId, depth + 1);
        return nk ? React.cloneElement(node, undefined, nk) : null;
    }

    function hasTag(node, depth) {
        if (!node || depth > 14) return false;
        if (Array.isArray(node)) return node.some(function (n) { return hasTag(n, depth + 1); });
        if (!React.isValidElement(node)) return false;
        if (node.key === "long-tag-profile") return true;
        return hasTag(node.props ? node.props.children : null, depth + 1);
    }

    var PROFILE_FILE = /user_?profile|UserProfile|profile_card|ProfileCard/i;
    var PROFILE_PART = /(Name|Username|PrimaryInfo|Header|Identity|Tag)[^/]*\.tsx?$/;

    function patchProfiles() {
        var mods = metro.modules || {};
        var count = 0;
        Object.keys(mods).forEach(function (k) {
            var m = mods[k];
            var fp = m && m.__filePath;
            if (typeof fp !== "string" || !PROFILE_FILE.test(fp) || !PROFILE_PART.test(fp)) return;
            var ex = m.publicModule && m.publicModule.exports;
            var entry = { file: fp, patched: 0 };
            PROFILE.candidates.push(entry);
            if (!ex || typeof ex !== "object") return;
            function after(obj, key, label) {
                unpatches.push(patcher.after(key, obj, function (args, res) {
                    try {
                        var p = args && args[0];
                        var uid = propUserId(p);
                        if (!PROFILE.seen[fp]) {
                            PROFILE.seen[fp] = (label ? label + " | " : "") + "props: " + (p && typeof p === "object" ? Object.keys(p).slice(0, 12).join(", ") : "-") +
                                (uid ? "" : " | no user id") + "\n" + outline(res, 0, []).join("\n");
                            setTimeout(changed, 0);
                        }
                        if (!uid || !res) return;
                        var tag = tagFor(uid);
                        if (!tag || hasTag(res, 0)) return;
                        var out = injectAfterName(res, namesOf(uid, p), tag, uid, 0);
                        if (out) {
                            if (!PROFILE.hits[fp]) { PROFILE.hits[fp] = true; diag("profile", true, "shown via " + fp.split("/").pop()); setTimeout(changed, 0); }
                            return out;
                        }
                    } catch (e) { }
                }));
                entry.patched++;
                count++;
            }
            Object.keys(ex).forEach(function (name) {
                var fn = ex[name];
                try {
                    if (typeof fn === "function" && !(fn.prototype && fn.prototype.render)) after(ex, name, name);
                    else if (fn && typeof fn === "object" && typeof fn.type === "function") after(fn, "type", name + " (memo)");
                    else if (fn && typeof fn === "object" && typeof fn.render === "function") after(fn, "render", name + " (ref)");
                } catch (e) { }
            });
        });
        return count;
    }

    // ================================================================
    // Actions
    // ================================================================

    function activate(id) {
        ACTIVE = id && SAVED[id] ? id : "";
        saveLocal();
        changed();
        redraw();
        pushOwn();
        toast(ACTIVE ? "Now wearing \"" + SAVED[ACTIVE].text + "\"" : "Tag removed");
    }

    function saveTag(tag, wear) {
        var t = cleanTag(tag);
        SAVED[t.id] = t;
        if (wear) ACTIVE = t.id;
        saveLocal();
        changed();
        redraw();
        pushSaved();
        if (wear || ACTIVE === t.id) pushOwn();
        toast(wear ? "Saved and equipped" : "Tag saved");
        return t;
    }

    function deleteTag(id) {
        var wasActive = ACTIVE === id;
        delete SAVED[id];
        if (wasActive) ACTIVE = "";
        saveLocal();
        changed();
        redraw();
        pushSaved();
        if (wasActive) pushOwn();
    }

    function pickImage(cb) {
        var picker = RN.NativeModules ? RN.NativeModules.ImagePickerManager : null;
        if (!picker || typeof picker.launchImageLibrary !== "function") {
            toast("Image picker not available, use an image link");
            return;
        }
        picker.launchImageLibrary({
            mediaType: "photo", includeBase64: true, maxWidth: 96, maxHeight: 96, quality: 0.85, selectionLimit: 1,
        }, function (res) {
            try {
                if (!res || res.didCancel) return;
                if (res.errorCode || res.errorMessage) { toast("Could not load the image"); return; }
                var a = res.assets && res.assets[0] ? res.assets[0] : res;
                if (!a || !a.base64) { toast("Could not read the image"); return; }
                var uri = "data:" + (a.type || "image/png") + ";base64," + a.base64;
                if (uri.length > MAX_IMG_CHARS) { toast("Image is too large (max. about 100 KB)"); return; }
                cb(uri);
            } catch (e) { toast("Image error: " + errText(e)); }
        });
    }

    function copy(text) {
        try { common.clipboard.setString(text); toast("Copied"); } catch (e) { toast("Copy failed"); }
    }

    function restoreKey(key) {
        var k = String(key || "").trim();
        if (k.length < 20) { toast("That is not a valid backup key"); return; }
        S.fbRefresh = k;
        token = null; tokenUntil = 0;
        signIn().then(function () {
            toast("Backup key restored");
            return pullMine();
        }).then(function () { return pushOwn(); }).catch(function (e) { fail(e); toast("Restore failed"); });
    }

    // ================================================================
    // UI parts
    // ================================================================

    function Card(p) {
        return h(View, { style: [{ backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 12 }, p.style] }, p.children);
    }

    function Label(p) {
        return h(Text, { style: { color: C.faint, fontSize: 12, fontWeight: "800", letterSpacing: 0.6, marginBottom: 8 } }, String(p.children).toUpperCase());
    }

    function Btn(p) {
        var bg = p.kind === "danger" ? C.red : p.kind === "ghost" ? C.neutral : C.brand;
        return h(Pressable, {
            onPress: p.disabled ? null : p.onPress,
            style: function (st) {
                return [{
                    backgroundColor: bg, opacity: p.disabled ? 0.45 : st.pressed ? 0.8 : 1,
                    borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, alignItems: "center",
                    flex: p.flex ? 1 : undefined, marginLeft: p.ml ? 8 : 0,
                }, p.style];
            },
        }, h(Text, { style: { color: "#fff", fontWeight: "700", fontSize: 14 } }, p.label));
    }

    function Segments(p) {
        return h(View, { style: { flexDirection: "row", backgroundColor: C.bg, borderRadius: 10, padding: 3, marginBottom: 12 } },
            p.options.map(function (o) {
                var on = o.value === p.value;
                return h(Pressable, {
                    key: o.value, onPress: function () { p.onChange(o.value); },
                    style: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center", backgroundColor: on ? C.card2 : "transparent" },
                }, h(Text, { style: { color: on ? C.text : C.muted, fontWeight: on ? "800" : "600", fontSize: 13 } }, o.label));
            }));
    }

    function SwitchRow(p) {
        return h(View, { style: { flexDirection: "row", alignItems: "center", paddingVertical: 8 } },
            h(View, { style: { flex: 1, paddingRight: 10 } },
                h(Text, { style: { color: C.text, fontSize: 15, fontWeight: "600" } }, p.label),
                p.sub ? h(Text, { style: { color: C.faint, fontSize: 12, marginTop: 2 } }, p.sub) : null),
            h(Switch, { value: !!p.value, onValueChange: p.onChange, trackColor: { true: C.brand, false: C.neutral }, thumbColor: "#fff" }));
    }

    function Input(p) {
        return h(TextInput, Object.assign({ placeholderTextColor: C.faint }, p, {
            style: [{ color: C.text, backgroundColor: C.bg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 }, p.style],
        }));
    }

    function ColorPicker(p) {
        var st = React.useState(p.value);
        var draft = st[0], setDraft = st[1];
        React.useEffect(function () { setDraft(p.value); }, [p.value]);
        return h(View, { style: { marginBottom: 10 } },
            h(View, { style: { flexDirection: "row", alignItems: "center", marginBottom: 8 } },
                h(View, { style: { width: 28, height: 28, borderRadius: 8, backgroundColor: p.value, borderWidth: 1, borderColor: C.line, marginRight: 10 } }),
                h(Text, { style: { color: C.text, fontWeight: "700", flex: 1 } }, p.label),
                h(Input, {
                    value: draft, autoCapitalize: "none", maxLength: 7,
                    onChangeText: function (v) { setDraft(v); var n = normHex(v, null); if (n) p.onChange(n); },
                    style: { width: 96, paddingVertical: 6, fontFamily: "monospace" },
                })),
            h(View, { style: { flexDirection: "row", flexWrap: "wrap" } },
                SWATCHES.map(function (c) {
                    var on = c === p.value;
                    return h(Pressable, {
                        key: c, onPress: function () { p.onChange(c); },
                        style: { width: 30, height: 30, borderRadius: 15, margin: 3, backgroundColor: c, borderWidth: on ? 3 : 1, borderColor: on ? "#ffffff" : C.line },
                    });
                })));
    }

    // Preview like a real message and a profile
    function Preview(p) {
        var u = me();
        var avatar = null;
        try { avatar = u && u.getAvatarURL ? u.getAvatarURL(undefined, 64) : null; } catch (e) { avatar = null; }
        var tag = p.tag;
        return h(View, { style: { backgroundColor: C.card2, borderRadius: 12, padding: 12, marginBottom: 12 } },
            h(Text, { style: { color: C.faint, fontSize: 11, fontWeight: "800", letterSpacing: 0.6, marginBottom: 10 } }, "PREVIEW"),
            h(View, { style: { flexDirection: "row" } },
                avatar ? h(Image, { source: { uri: avatar }, style: { width: 40, height: 40, borderRadius: 20, marginRight: 10 } })
                    : h(View, { style: { width: 40, height: 40, borderRadius: 20, marginRight: 10, backgroundColor: C.brand } }),
                h(View, { style: { flex: 1 } },
                    h(View, { style: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" } },
                        h(Text, { style: { color: C.text, fontSize: 16, fontWeight: "700" } }, myName()),
                        tag ? h(TagView, { tag: tag, ownerId: myId() }) : null,
                        h(Text, { style: { color: C.faint, fontSize: 12, marginLeft: 6 } }, "Today at 9:41 PM")),
                    h(Text, { style: { color: C.muted, marginTop: 3 } }, tag ? "This is how other Endcord users see you." : "You are not wearing a tag."))),
            h(View, { style: { flexDirection: "row", alignItems: "center", marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line } },
                h(Text, { style: { color: C.faint, fontSize: 11, marginRight: 6 } }, "Profile:"),
                h(Text, { style: { color: C.text, fontSize: 20, fontWeight: "800" } }, myName()),
                tag ? h(TagView, { tag: tag, ownerId: myId(), scale: 1.25 }) : null),
            tag && (tag.outline || tag.iconType === "lib" || tag.iconType === "img") ? h(Text, { style: { color: C.faint, fontSize: 11, marginTop: 8 } },
                (tag.outline ? "Discord does not draw outlines in the chat. " : "") +
                (tag.iconType === "lib" || tag.iconType === "img" ? "In the chat, the icon appears right before the tag." : "")) : null);
    }

    // ================================================================
    // Icon library
    // ================================================================

    function IconLibrary(p) {
        var st = React.useState("");
        var q = st[0].toLowerCase().trim();
        var list = ICON_NAMES.filter(function (n) { return !q || n.indexOf(q) !== -1; });
        return h(View, null,
            h(Input, { value: st[0], onChangeText: st[1], autoCapitalize: "none", placeholder: "Search " + ICON_NAMES.length + " icons (crown, star, heart …)", style: { marginBottom: 10 } }),
            h(ScrollView, { style: { maxHeight: 280 }, nestedScrollEnabled: true },
                h(View, { style: { flexDirection: "row", flexWrap: "wrap" } },
                    list.map(function (n) {
                        var on = n === p.value;
                        return h(Pressable, {
                            key: n, onPress: function () { p.onChange(n); },
                            style: {
                                width: 44, height: 44, margin: 3, borderRadius: 10, alignItems: "center", justifyContent: "center",
                                backgroundColor: on ? p.bg : C.bg, borderWidth: on ? 2 : 0, borderColor: "#ffffff",
                            },
                        }, h(Image, { source: { uri: ICONS[n] }, style: { width: 22, height: 22, tintColor: on ? p.fg : C.muted } }));
                    }),
                    list.length ? null : h(Text, { style: { color: C.faint, padding: 10 } }, "No icon found."))),
            h(Text, { style: { color: C.faint, fontSize: 11, marginTop: 6 } }, "Selected: " + p.value));
    }

    // ================================================================
    // Editor
    // ================================================================

    function Editor(p) {
        var st = React.useState(cleanTag(p.start || { text: "MY TAG" }));
        var tag = st[0], setTag = st[1];
        React.useEffect(function () { if (p.start) setTag(cleanTag(p.start)); }, [p.start]);
        var linkSt = React.useState(tag.link || "");

        function set(k, v) { var n = clone(tag); n[k] = v; setTag(n); }

        var isEdit = !!SAVED[tag.id];

        return h(View, null,
            h(Preview, { tag: tag }),

            h(Card, null,
                h(Label, null, "Text"),
                h(Input, { value: tag.text, maxLength: MAX_TEXT, onChangeText: function (v) { set("text", v); }, placeholder: "e.g. OFFICIAL", style: { fontWeight: "800", fontSize: 15 } }),
                h(View, { style: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 } },
                    h(Pressable, { onPress: function () { set("text", tag.text.toUpperCase()); } },
                        h(Text, { style: { color: C.brand, fontWeight: "700", fontSize: 12 } }, "UPPERCASE")),
                    h(Text, { style: { color: C.faint, fontSize: 12 } }, tag.text.length + "/" + MAX_TEXT))),

            h(Card, null,
                h(Label, null, "Colors"),
                h(ColorPicker, { label: "Background", value: tag.bg, onChange: function (v) { set("bg", v); } }),
                h(ColorPicker, { label: "Text and icon", value: tag.fg, onChange: function (v) { set("fg", v); } })),

            h(Card, null,
                h(Label, null, "Outline"),
                h(SwitchRow, { label: "Show outline", sub: "Border around the tag (lists, profile, preview)", value: tag.outline, onChange: function (v) { set("outline", v); } }),
                tag.outline ? h(ColorPicker, { label: "Outline color", value: tag.outlineColor, onChange: function (v) { set("outlineColor", v); } }) : null),

            h(Card, null,
                h(Label, null, "Icon before the text"),
                h(Segments, {
                    value: tag.iconType, onChange: function (v) { set("iconType", v); },
                    options: [{ label: "None", value: "none" }, { label: "Check", value: "check" }, { label: "Library", value: "lib" }, { label: "Image", value: "img" }],
                }),
                tag.iconType === "check" ? h(Text, { style: { color: C.muted, fontSize: 13 } }, "The check mark from the OFFICIAL tag. In the chat it sits inside the box.") : null,
                tag.iconType === "lib" ? h(IconLibrary, { value: tag.icon, bg: tag.bg, fg: tag.fg, onChange: function (v) { set("icon", v); } }) : null,
                tag.iconType === "img" ? h(View, null,
                    h(View, { style: { flexDirection: "row", alignItems: "center", marginBottom: 10 } },
                        tag.img || tag.link
                            ? h(Image, { source: { uri: tag.link || tag.img }, style: { width: 44, height: 44, borderRadius: 10, marginRight: 12, backgroundColor: C.bg } })
                            : h(View, { style: { width: 44, height: 44, borderRadius: 10, marginRight: 12, backgroundColor: C.bg } }),
                        h(Btn, { label: "Pick from gallery", flex: true, onPress: function () { pickImage(function (uri) { var n = clone(tag); n.img = uri; n.link = ""; linkSt[1](""); setTag(n); }); } })),
                    h(Input, {
                        value: linkSt[0], autoCapitalize: "none", placeholder: "or image link (https://…png)",
                        onChangeText: function (v) {
                            linkSt[1](v);
                            var n = clone(tag);
                            n.link = /^https:\/\/\S+$/.test(v.trim()) ? v.trim() : "";
                            if (n.link) n.img = "";
                            setTag(n);
                        },
                    }),
                    h(Text, { style: { color: C.faint, fontSize: 11, marginTop: 6 } }, "Square image, max. about 100 KB. Own images are not tinted.")) : null),

            h(View, { style: { flexDirection: "row", marginBottom: 8 } },
                h(Btn, { label: isEdit ? "Save changes" : "Save", kind: "ghost", flex: true, disabled: !tag.text.trim(), onPress: function () { var t = saveTag(tag, false); if (p.onDone) p.onDone(t); } }),
                h(Btn, { label: "Save & equip", flex: true, ml: true, disabled: !tag.text.trim(), onPress: function () { var t = saveTag(tag, true); if (p.onDone) p.onDone(t); } })),
            isEdit ? h(Btn, { label: "Start a new tag", kind: "ghost", style: { marginBottom: 12 }, onPress: function () { setTag(cleanTag({ text: "MY TAG" })); linkSt[1](""); } }) : null);
    }

    // ================================================================
    // Pages: My tags, Presets, Status
    // ================================================================

    function MyTags(p) {
        var ids = Object.keys(SAVED);
        return h(View, null,
            h(Preview, { tag: ACTIVE ? SAVED[ACTIVE] : null }),
            ids.length === 0 ? h(Card, null,
                h(Text, { style: { color: C.text, fontWeight: "700", fontSize: 15 } }, "No tags yet"),
                h(Text, { style: { color: C.muted, marginTop: 4 } }, "Pick a preset or build your own in the editor."),
                h(View, { style: { flexDirection: "row", marginTop: 12 } },
                    h(Btn, { label: "Presets", kind: "ghost", flex: true, onPress: function () { p.go("presets"); } }),
                    h(Btn, { label: "Editor", flex: true, ml: true, onPress: function () { p.edit(null); } })))
                : h(Card, null,
                    h(Label, null, "Your tags (" + ids.length + ")"),
                    ids.map(function (id, i) {
                        var t = SAVED[id];
                        var on = id === ACTIVE;
                        return h(View, { key: id, style: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line } },
                            h(Pressable, { onPress: function () { activate(on ? "" : id); }, style: { flex: 1, flexDirection: "row", alignItems: "center" } },
                                h(View, { style: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? C.brand : C.faint, alignItems: "center", justifyContent: "center", marginRight: 10 } },
                                    on ? h(View, { style: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.brand } }) : null),
                                h(TagView, { tag: t, ownerId: myId(), noMargin: true, scale: 1.15 }),
                                on ? h(Text, { style: { color: C.green, fontSize: 12, fontWeight: "700", marginLeft: 8 } }, "EQUIPPED") : null),
                            h(Pressable, { onPress: function () { p.edit(t); }, style: { paddingHorizontal: 10, paddingVertical: 6 } },
                                h(Text, { style: { color: C.brand, fontWeight: "700" } }, "Edit")),
                            h(Pressable, {
                                onPress: function () {
                                    alert({
                                        title: "Delete tag?", content: "\"" + t.text + "\" will be removed from your tags.",
                                        confirmText: "Delete", confirmColor: "red", cancelText: "Cancel",
                                        onConfirm: function () { deleteTag(id); },
                                    });
                                }, style: { paddingHorizontal: 6, paddingVertical: 6 },
                            }, h(Text, { style: { color: C.red, fontWeight: "700" } }, "Delete")));
                    }),
                    ACTIVE ? h(Btn, { label: "Unequip (wear no tag)", kind: "ghost", style: { marginTop: 10 }, onPress: function () { activate(""); } }) : null),
            h(Text, { style: { color: C.faint, fontSize: 12, textAlign: "center", marginBottom: 12 } }, "Tap a tag to equip it. Only Endcord users with Long Tags can see it."));
    }

    function Presets(p) {
        return h(Card, null,
            h(Label, null, "Presets"),
            h(Text, { style: { color: C.muted, marginBottom: 8, fontSize: 13 } }, "Equip directly or use as a starting point in the editor."),
            PRESETS.map(function (pr, i) {
                var t = cleanTag(pr);
                return h(View, { key: pr.id, style: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line } },
                    h(View, { style: { flex: 1, flexDirection: "row" } }, h(TagView, { tag: t, noMargin: true, scale: 1.2 })),
                    h(Pressable, { onPress: function () { var c = clone(pr); c.id = newId(); p.edit(c); }, style: { paddingHorizontal: 10, paddingVertical: 6 } },
                        h(Text, { style: { color: C.muted, fontWeight: "700" } }, "Customize")),
                    h(Pressable, {
                        onPress: function () {
                            var exist = Object.keys(SAVED).filter(function (k) { return SAVED[k].preset === pr.id; })[0];
                            if (exist) { activate(exist); return; }
                            var c = clone(pr); c.id = newId(); c.preset = pr.id;
                            saveTag(c, true);
                        },
                        style: { backgroundColor: C.brand, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
                    }, h(Text, { style: { color: "#fff", fontWeight: "700" } }, "Equip")));
            }));
    }

    var DIAG_LABELS = { rows: "Tag in chat", lists: "Tag in member lists", profile: "Tag in profiles", slash: "Slash command /long-tag" };

    function Status() {
        var keySt = React.useState("");
        var showFiles = React.useState(false);
        return h(View, null,
            h(Card, null,
                h(Label, null, "Sync"),
                h(View, { style: { flexDirection: "row", alignItems: "center" } },
                    h(View, { style: { width: 10, height: 10, borderRadius: 5, backgroundColor: SYNC.ok ? C.green : C.red, marginRight: 8 } }),
                    h(Text, { style: { color: C.text, fontWeight: "700", flex: 1 } }, SYNC.ok ? "Connected" : "Not connected")),
                h(Text, { style: { color: C.faint, fontSize: 12, marginTop: 4 } }, SYNC.text),
                h(Text, { style: { color: C.muted, marginTop: 8 } }, SYNC.users + " Endcord users are wearing a Long Tag right now."),
                SYNC.last ? h(Text, { style: { color: C.faint, fontSize: 12, marginTop: 2 } }, "Last update: " + new Date(SYNC.last).toLocaleTimeString()) : null,
                h(Btn, { label: "Sync now", kind: "ghost", style: { marginTop: 10 }, onPress: function () { pullAll(); pullMine(); toast("Syncing …"); } })),
            h(Card, null,
                h(Label, null, "Backup key"),
                h(Text, { style: { color: C.muted, fontSize: 13 } }, "Your tag slot is tied to this device. Copy the key and keep it private. On a new phone or after reinstalling, paste it here to get your tags back."),
                h(Btn, { label: "Copy backup key", style: { marginTop: 10 }, disabled: !S.fbRefresh, onPress: function () { copy(S.fbRefresh); } }),
                h(View, { style: { flexDirection: "row", marginTop: 10 } },
                    h(Input, { value: keySt[0], onChangeText: keySt[1], autoCapitalize: "none", placeholder: "Paste backup key", style: { flex: 1 } }),
                    h(Btn, { label: "Restore", ml: true, kind: "ghost", disabled: !keySt[0].trim(), onPress: function () { restoreKey(keySt[0]); keySt[1](""); } }))),
            h(Card, null,
                h(Label, null, "Features"),
                Object.keys(DIAG_LABELS).map(function (k) {
                    var d = DIAG[k] || { ok: false, detail: "not started" };
                    return h(View, { key: k, style: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 6 } },
                        h(View, { style: { width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: d.ok ? C.green : C.red } }),
                        h(View, { style: { flex: 1, marginLeft: 10 } },
                            h(Text, { style: { color: C.text, fontWeight: "700" } }, DIAG_LABELS[k]),
                            d.detail ? h(Text, { style: { color: C.faint, fontSize: 12 } }, d.detail) : null));
                }),
                h(Pressable, { onPress: function () { showFiles[1](!showFiles[0]); }, style: { marginTop: 6 } },
                    h(Text, { style: { color: C.brand, fontWeight: "700", fontSize: 12 } }, showFiles[0] ? "Hide profile details" : "Show profile details (for bug reports)")),
                showFiles[0] ? h(View, { style: { marginTop: 6 } },
                    PROFILE.candidates.length ? PROFILE.candidates.map(function (c) {
                        return h(View, { key: c.file },
                            h(Text, { style: { color: PROFILE.hits[c.file] ? C.green : PROFILE.seen[c.file] ? C.text : C.faint, fontSize: 10, fontFamily: "monospace" } },
                                (PROFILE.hits[c.file] ? "HIT " : PROFILE.seen[c.file] ? "RUN " : c.patched ? "ok  " : "--  ") + c.file),
                            PROFILE.seen[c.file] && /PrimaryInfo|Name|DiscordTag|Header/.test(c.file)
                                ? h(Text, { style: { color: C.muted, fontSize: 9, fontFamily: "monospace", marginLeft: 10, marginBottom: 6 } }, PROFILE.seen[c.file])
                                : null);
                    }) : h(Text, { style: { color: C.faint, fontSize: 11 } }, "No profile parts found.")) : null),
            h(Text, { style: { color: C.faint, fontSize: 11, textAlign: "center", marginBottom: 12 } }, NAME + " " + VERSION + " · Made by S1paQ"));
    }

    // ================================================================
    // Main menu
    // ================================================================

    function Menu(p) {
        useUpdates();
        var tabSt = React.useState("mine");
        var tab = tabSt[0], setTab = tabSt[1];
        var editSt = React.useState(null);

        function edit(t) {
            editSt[1](t ? clone(t) : cleanTag({ text: "MY TAG" }));
            setTab("editor");
        }

        var body = tab === "mine" ? h(MyTags, { go: setTab, edit: edit })
            : tab === "presets" ? h(Presets, { edit: edit })
            : tab === "editor" ? h(Editor, { start: editSt[0], onDone: function () { setTab("mine"); } })
            : h(Status);

        return h(View, { style: { padding: p.compact ? 0 : 14 } },
            h(View, { style: { backgroundColor: C.brand, borderRadius: 16, padding: 16, marginBottom: 12 } },
                h(View, { style: { flexDirection: "row", alignItems: "center" } },
                    h(Text, { style: { color: "#fff", fontSize: 22, fontWeight: "900", flex: 1 } }, "Long Tags"),
                    h(TagView, { tag: cleanTag({ text: "BY S1PAQ", bg: "#ffffff", fg: "#5865f2", iconType: "lib", icon: "sparkles" }), noMargin: true })),
                h(Text, { style: { color: "rgba(255,255,255,0.85)", marginTop: 4, fontSize: 13 } }, "Your own tag behind your name, visible to every Endcord user with Long Tags.")),
            h(Segments, {
                value: tab, onChange: setTab,
                options: [{ label: "Mine", value: "mine" }, { label: "Presets", value: "presets" }, { label: "Editor", value: "editor" }, { label: "Status", value: "status" }],
            }),
            body);
    }

    function SettingsPage() {
        return h(ScrollView, { style: { flex: 1 }, keyboardShouldPersistTaps: "handled" }, h(Menu, null));
    }

    function openMenu() {
        try {
            alert({
                title: "Long Tags",
                content: h(ScrollView, { style: { maxHeight: 560 }, keyboardShouldPersistTaps: "handled", nestedScrollEnabled: true }, h(Menu, { compact: true })),
                confirmText: "Done",
                onConfirm: function () { },
            });
        } catch (e) {
            toast("Could not open the menu: " + errText(e));
        }
    }

    // ================================================================
    // Start / stop
    // ================================================================

    function safely(name, fn) {
        try { fn(); return null; } catch (e) { log.warn(NAME + ": " + name + " failed", e); return e; }
    }

    function diag(key, ok, detail) {
        DIAG[key] = { ok: !!ok, detail: detail ? String(detail) : "" };
    }

    var timer = null;

    return {
        onLoad: function () {
            loadLocal();

            var e1 = safely("chat", patchRows);
            diag("rows", !e1, e1 ? errText(e1) : "tag behind the name in messages");

            var lists = 0;
            var e2 = safely("lists", function () { lists = patchUserRows(); });
            diag("lists", !e2 && lists > 0, e2 ? errText(e2) : lists ? "active in " + lists + " lists" : "member lists not found");

            var prof = 0;
            var e4 = safely("profile", function () { prof = patchProfiles(); });
            diag("profile", false, e4 ? errText(e4) : prof ? "ready in " + prof + " profile parts, open a profile to test" : "profile parts not found");

            var e3 = safely("slash command", function () {
                unpatches.push(vd.commands.registerCommand({
                    name: "long-tag", displayName: "long-tag",
                    description: "Open Long Tags: your own tag behind your name",
                    displayDescription: "Open Long Tags: your own tag behind your name",
                    options: [], applicationId: "-1", inputType: 1, type: 1,
                    execute: function () { openMenu(); return null; },
                }));
            });
            diag("slash", !e3, e3 ? errText(e3) : "/long-tag opens the menu");

            if (!serverReady()) SYNC.text = "Server not set up yet";
            pullAll();
            pullMine().then(function () { if (ACTIVE) pushOwn(); });
            timer = setInterval(pullAll, SYNC_EVERY);
        },

        onUnload: function () {
            if (timer) clearInterval(timer);
            timer = null;
            unpatches.splice(0).forEach(function (u) { try { u(); } catch (e) { } });
            redraw();
        },

        settings: SettingsPage,
    };
})()
