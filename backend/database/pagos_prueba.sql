USE printflow;
CREATE TABLE IF NOT EXISTS pagos_checkout (
  id VARCHAR(20) PRIMARY KEY,
  cliente INT NOT NULL,
  intento CHAR(36) NOT NULL,
  metodo VARCHAR(16) NOT NULL,
  centavos INT UNSIGNED NOT NULL,
  articulos JSON NOT NULL,
  referencia VARCHAR(255),
  url TEXT,
  confirmado BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE KEY intento_cliente (cliente, intento),
  FOREIGN KEY (cliente) REFERENCES clientes(id_cliente)
) ENGINE=InnoDB;
