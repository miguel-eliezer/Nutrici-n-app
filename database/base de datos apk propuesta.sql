-- Esquema PostgreSQL reconstruido a partir del modelo de las fotografias.
-- La sentencia CREATE DATABASE se deja comentada porque debe ejecutarse
-- conectado a una base administrativa (por ejemplo, postgres).
-- CREATE DATABASE protecto_transporte;

BEGIN;

CREATE TABLE IF NOT EXISTS tipo_pasajero (
    tipo_pasajero_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    categoria VARCHAR(80) NOT NULL UNIQUE,
    porcentaje_descuento NUMERIC(5, 2) NOT NULL DEFAULT 0
        CHECK (porcentaje_descuento BETWEEN 0 AND 100),
    descripcion VARCHAR(255),
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS perfil (
    perfil_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    nivel INTEGER CHECK (nivel >= 0)
);

CREATE TABLE IF NOT EXISTS datos_personales (
    persona_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    documento_identidad VARCHAR(30) NOT NULL UNIQUE,
    fecha_nacimiento DATE,
    email VARCHAR(150),
    telefono VARCHAR(30),
    direccion VARCHAR(255),
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    tipo_pasajero_id BIGINT REFERENCES tipo_pasajero(tipo_pasajero_id)
        ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS parada (
    parada_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS usuario (
    usuario_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    contrasena_hash VARCHAR(255) NOT NULL,
    codigo_verificacion VARCHAR(120),
    codigo_verificacion_expira TIMESTAMPTZ,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    persona_id BIGINT NOT NULL UNIQUE REFERENCES datos_personales(persona_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    perfil_id BIGINT NOT NULL REFERENCES perfil(perfil_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS oficina_comercial (
    oficina_comercial_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    direccion VARCHAR(255),
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    en_linea BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS unidad (
    unidad_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    capacidad INTEGER NOT NULL CHECK (capacidad > 0),
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ruta (
    ruta_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ruta_tramo (
    ruta_tramo_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    monto NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (monto >= 0),
    kilometros NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (kilometros >= 0),
    origen_parada_id BIGINT NOT NULL REFERENCES parada(parada_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    destino_parada_id BIGINT NOT NULL REFERENCES parada(parada_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

-- Relacion entre una ruta y sus tramos.
CREATE TABLE IF NOT EXISTS ruta_oficina_tramo (
    ruta_oficina_tramo_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ruta_id BIGINT NOT NULL REFERENCES ruta(ruta_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    ruta_tramo_id BIGINT NOT NULL REFERENCES ruta_tramo(ruta_tramo_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (ruta_id, ruta_tramo_id)
);

CREATE TABLE IF NOT EXISTS taquilla (
    taquilla_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    en_linea BOOLEAN NOT NULL DEFAULT FALSE
);

-- Relacion oficina comercial - taquilla.
CREATE TABLE IF NOT EXISTS oficina_taquilla (
    oficina_taquilla_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    oficina_comercial_id BIGINT NOT NULL REFERENCES oficina_comercial(oficina_comercial_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    taquilla_id BIGINT NOT NULL REFERENCES taquilla(taquilla_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (oficina_comercial_id, taquilla_id)
);

CREATE TABLE IF NOT EXISTS oficina_taquilla_usuario (
    relacion_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    oficina_taquilla_id BIGINT NOT NULL REFERENCES oficina_taquilla(oficina_taquilla_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    usuario_id BIGINT NOT NULL REFERENCES usuario(usuario_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (oficina_taquilla_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS metodo_pago (
    metodo_pago_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

-- Entidad financiera o proveedor asociado al pago.
CREATE TABLE IF NOT EXISTS ente (
    ente_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    cuenta VARCHAR(80),
    estado BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS pago (
    pago_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    referencia VARCHAR(80) UNIQUE,
    monto NUMERIC(12, 2) NOT NULL CHECK (monto >= 0),
    fecha_pago TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(30) NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'aprobado', 'rechazado', 'anulado')),
    metodo_pago_id BIGINT NOT NULL REFERENCES metodo_pago(metodo_pago_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    ente_id BIGINT REFERENCES ente(ente_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    usuario_id BIGINT REFERENCES usuario(usuario_id)
        ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS boleto (
    boleto_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    numero_boleto VARCHAR(50) NOT NULL UNIQUE,
    fecha_emision TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_viaje DATE,
    asiento VARCHAR(10),
    precio NUMERIC(12, 2) NOT NULL CHECK (precio >= 0),
    estado VARCHAR(30) NOT NULL DEFAULT 'emitido'
        CHECK (estado IN ('reservado', 'emitido', 'usado', 'anulado')),
    usuario_id BIGINT NOT NULL REFERENCES usuario(usuario_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    tipo_pasajero_id BIGINT NOT NULL REFERENCES tipo_pasajero(tipo_pasajero_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    unidad_id BIGINT REFERENCES unidad(unidad_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    ruta_id BIGINT REFERENCES ruta(ruta_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    pago_id BIGINT UNIQUE REFERENCES pago(pago_id)
        ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_usuario_perfil ON usuario(perfil_id);
CREATE INDEX IF NOT EXISTS idx_persona_tipo_pasajero ON datos_personales(tipo_pasajero_id);
CREATE INDEX IF NOT EXISTS idx_boleto_ruta ON boleto(ruta_id);
CREATE INDEX IF NOT EXISTS idx_ruta_tramo_origen ON ruta_tramo(origen_parada_id);
CREATE INDEX IF NOT EXISTS idx_ruta_tramo_destino ON ruta_tramo(destino_parada_id);
CREATE INDEX IF NOT EXISTS idx_boleto_fecha_viaje ON boleto(fecha_viaje);
CREATE INDEX IF NOT EXISTS idx_pago_fecha ON pago(fecha_pago);

COMMIT;
