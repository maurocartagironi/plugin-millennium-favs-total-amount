local logger     = require("logger")
local millennium = require("millennium")

-- Este plugin no necesita backend: todo se hace en la página de la tienda.
-- Millennium requiere un punto de entrada, así que solo informa que cargó.

local function on_load()
    logger:info("Wishlist Total cargado (Millennium " .. millennium.version() .. ")")
    millennium.ready()
end

local function on_unload()
    logger:info("Wishlist Total descargado")
end

return {
    on_load = on_load,
    on_unload = on_unload,
}
