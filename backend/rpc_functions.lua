local logger     = require("logger")
local millennium = require("millennium")
local http       = require("http")
local utils      = require("utils")

-- Sin dependencias de JSON: algunas versiones de Millennium no traen cjson
local function json_str(v)
    if v == nil then return "null" end
    v = tostring(v):gsub('\\', '\\\\'):gsub('"', '\\"'):gsub("[%c]", " ")
    return '"' .. v .. '"'
end

local function json_num(v)
    return tostring(tonumber(v) or 0)
end

-- Valores por defecto (porcentajes sobre el precio en dólar oficial)
--   iva   : IVA servicios digitales (21%)
--   extra : Ingresos Brutos u otros recargos de tu provincia (2% = CABA / Prov. Buenos Aires)
--   rate  : cotización fija manual; 0 = usar dólar oficial automático
local DEFAULTS = { iva = 21, extra = 2, rate = 0 }

local RATE_URLS = {
    oficial = "https://dolarapi.com/v1/dolares/oficial",
}
local RATE_CACHE_SEC = 30 * 60

local cache = {}

local function get_setting(key)
    local value = millennium.config.get(key)
    if value == nil then return DEFAULTS[key] end
    return tonumber(value) or DEFAULTS[key]
end

local function fetch_rate(kind)
    local now = math.floor(utils.time())
    local c = cache[kind]
    if c and (now - c.at) < RATE_CACHE_SEC then
        return c, nil
    end

    local res, err = http.get(RATE_URLS[kind], { timeout = 10 })
    if not res or res.status ~= 200 then
        return c, err or ("HTTP " .. tostring(res and res.status))
    end

    local venta = tonumber(string.match(res.body, '"venta"%s*:%s*([%d%.]+)'))
    if not venta then
        return c, "respuesta inválida de dolarapi (" .. kind .. ")"
    end

    cache[kind] = {
        venta = venta,
        fecha = string.match(res.body, '"fechaActualizacion"%s*:%s*"([^"]*)"') or "",
        at = now,
    }
    return cache[kind], nil
end

---@ffi
--- Devuelve la configuración y la cotización como JSON
---@return string
function getPricing()
    local manual = get_setting("rate")
    local rate, err = nil, nil
    local source = "manual"

    if manual and manual > 0 then
        rate = manual
    else
        local r
        r, err = fetch_rate("oficial")
        if r then
            rate = r.venta
            source = "oficial " .. r.fecha
        end
    end

    if err then logger:warn("No se pudo obtener la cotización: " .. tostring(err)) end

    return string.format('{"rate":%s,"source":%s,"iva":%s,"extra":%s,"error":%s}',
        json_num(rate), json_str(source), json_num(get_setting("iva")),
        json_num(get_setting("extra")), json_str(err))
end

---@ffi
--- Guarda un ajuste numérico (iva, extra, rate)
---@param key string
---@param value string
---@return boolean
function setSetting(key, value)
    if DEFAULTS[key] == nil then return false end
    local normalized = string.gsub(value or "", ",", ".")
    local n = tonumber(normalized)
    if n == nil or n < 0 then return false end
    millennium.config.set(key, n)
    logger:info(string.format("Ajuste %s = %s", key, tostring(n)))
    return true
end

---@ffi
--- Devuelve los ajustes actuales como JSON
---@return string
function getSettings()
    return string.format('{"iva":%s,"extra":%s,"rate":%s}',
        json_num(get_setting("iva")), json_num(get_setting("extra")), json_num(get_setting("rate")))
end

logger:info("Total de Deseados: funciones RPC registradas")
