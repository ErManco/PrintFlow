-- =========================================================
-- ACTUALIZACIÓN: Módulo de Seguimiento de Pedidos
-- Fecha: Noviembre 2026
-- Descripción: Script para agregar la funcionalidad de seguimiento
-- =========================================================

-- 1. INSERTAR ESTADOS INICIALES (Si la tabla de pedidos está vacía)
-- Nota: Como la tabla `pedidos` ya existe en la BD, solo insertamos
-- pedidos de prueba con diferentes estados para probar la barrita.
INSERT INTO pedidos (id_pedido, fecha, id_cliente, total, estado) 
VALUES 
('PED-005', '2026-11-04', 1, 349.00, 'Pendiente'),
('PED-006', '2026-11-05', 2, 598.00, 'En proceso'),
('PED-007', '2026-11-06', 3, 299.00, 'Enviado'),
('PED-008', '2026-11-07', 4, 897.00, 'Entregado')
ON DUPLICATE KEY UPDATE 
    estado = VALUES(estado);

-- 2. AGREGAR UNA COLUMNA PARA NOTAS O HISTORIAL (Opcional pero recomendado)
-- Si quieres que el admin pueda dejar un comentario cuando cambia el estado
-- (Ej. "Se envió por FedEx con el número de guía 12345")
-- Descomenta la siguiente línea si tu compañera está de acuerdo:
-- ALTER TABLE pedidos ADD COLUMN notas_seguimiento TEXT NULL;

-- 3. ACTUALIZACIÓN DE PRUEBA (Para simular lo que hace el botón del Admin)
-- Actualizamos el PED-005 de "Pendiente" a "Enviado"
UPDATE pedidos 
SET estado = 'Enviado' 
WHERE id_pedido = 'PED-005';

-- =========================================================
-- SCRIPT: Creación de tablas para el flujo de Pedidos
-- =========================================================

-- 1. Tabla de Pedidos (Si no existe)
CREATE TABLE IF NOT EXISTS pedidos (
    id_pedido VARCHAR(20) PRIMARY KEY,
    fecha DATE NOT NULL,
    id_cliente INT NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'Pendiente'
);

-- 1. Borramos la tabla si se quedó a medias
DROP TABLE IF EXISTS pedido_detalles;

-- 2. La creamos con la misma configuración (ENGINE, CHARSET y COLLATE) que pedidos
CREATE TABLE pedido_detalles (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL,
    id_producto VARCHAR(20) NOT NULL,
    cantidad INT NOT NULL,
    talla VARCHAR(10) NOT NULL,
    color VARCHAR(20) NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_detalle_pedido FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Insertar pedidos de prueba (Si no tienes)
INSERT INTO pedidos (id_pedido, fecha, id_cliente, total, estado) VALUES
('PED-001', '2026-10-31', 1, 598.00, 'En proceso'),
('PED-002', '2026-11-01', 2, 299.00, 'Enviado'),
('PED-003', '2026-11-02', 3, 897.00, 'Entregado'),
('PED-004', '2026-11-03', 4, 299.00, 'Pendiente')
ON DUPLICATE KEY UPDATE estado = VALUES(estado);

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertamos las categorías que tenemos en el catálogo
INSERT INTO categorias (nombre) VALUES 
('Geométrico'),
('Floral'),
('Espacial'),
('Naturaleza')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);