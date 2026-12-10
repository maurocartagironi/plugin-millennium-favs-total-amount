local logger     = require("logger")
local millennium = require("millennium")

require("rpc_functions")

local function on_load()
    logger:info("Total de Deseados cargado (Millennium " .. millennium.version() .. ")")
    millennium.ready()
end

local function on_unload()
    logger:info("Total de Deseados descargado")
end

local function on_frontend_loaded()
    logger:info("Frontend listo")
end

return {
    on_load = on_load,
    on_unload = on_unload,
    on_frontend_loaded = on_frontend_loaded,
}
