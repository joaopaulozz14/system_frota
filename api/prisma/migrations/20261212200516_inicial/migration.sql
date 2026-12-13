-- CreateTable
CREATE TABLE `usuario` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(120) NOT NULL,
    `email` VARCHAR(160) NOT NULL,
    `senha_hash` VARCHAR(100) NOT NULL,
    `perfil` ENUM('ADMIN', 'GESTOR', 'MECANICO') NOT NULL DEFAULT 'MECANICO',
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usuario_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `onibus` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `placa` VARCHAR(8) NOT NULL,
    `modelo` VARCHAR(80) NOT NULL,
    `marca` VARCHAR(80) NOT NULL,
    `ano` INTEGER NOT NULL,
    `km_atual` INTEGER NOT NULL,
    `proxima_revisao` INTEGER NULL,
    `km_ultima_troca_oleo` INTEGER NULL,
    `status` ENUM('ATIVO', 'EM_REVISAO', 'EM_MANUTENCAO', 'INATIVO') NOT NULL DEFAULT 'ATIVO',
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `onibus_placa_key`(`placa`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `peca` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(120) NOT NULL,
    `codigo` VARCHAR(40) NOT NULL,
    `fabricante` VARCHAR(80) NOT NULL,
    `categoria` VARCHAR(60) NOT NULL,
    `descricao` TEXT NULL,
    `unidade` VARCHAR(10) NOT NULL DEFAULT 'un',
    `valor` DECIMAL(10, 2) NOT NULL,
    `quantidade` INTEGER NOT NULL DEFAULT 0,
    `estoque_minimo` INTEGER NOT NULL DEFAULT 0,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `peca_codigo_key`(`codigo`),
    INDEX `peca_categoria_idx`(`categoria`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `peca_aplicacao` (
    `peca_id` INTEGER NOT NULL,
    `modelo` VARCHAR(80) NOT NULL,

    PRIMARY KEY (`peca_id`, `modelo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `movimentacao_estoque` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `peca_id` INTEGER NOT NULL,
    `usuario_id` INTEGER NOT NULL,
    `os_id` INTEGER NULL,
    `tipo` ENUM('ENTRADA', 'SAIDA', 'USO_OS', 'DEVOLUCAO_OS') NOT NULL,
    `quantidade` INTEGER NOT NULL,
    `observacao` VARCHAR(255) NULL,
    `data` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `movimentacao_estoque_peca_id_data_idx`(`peca_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ordem_servico` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `onibus_id` INTEGER NOT NULL,
    `autor_abertura_id` INTEGER NOT NULL,
    `descricao` VARCHAR(255) NOT NULL,
    `status` ENUM('ABERTO', 'EM_ANDAMENTO', 'FECHADO') NOT NULL DEFAULT 'ABERTO',
    `km_registrado` INTEGER NOT NULL,
    `data_abertura` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `data_fechamento` DATETIME(3) NULL,
    `atualizado_em` DATETIME(3) NOT NULL,

    INDEX `ordem_servico_status_idx`(`status`),
    INDEX `ordem_servico_onibus_id_idx`(`onibus_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `os_peca` (
    `os_id` INTEGER NOT NULL,
    `peca_id` INTEGER NOT NULL,
    `quantidade` INTEGER NOT NULL,

    PRIMARY KEY (`os_id`, `peca_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `observacao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `os_id` INTEGER NOT NULL,
    `usuario_id` INTEGER NOT NULL,
    `texto` TEXT NOT NULL,
    `data` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `historico_os` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `os_id` INTEGER NOT NULL,
    `usuario_id` INTEGER NOT NULL,
    `acao` VARCHAR(160) NOT NULL,
    `data` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `configuracao` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `nome_organizacao` VARCHAR(120) NOT NULL,
    `intervalo_troca_oleo_km` INTEGER NOT NULL DEFAULT 10000,
    `aviso_antecedencia_km` INTEGER NOT NULL DEFAULT 2000,
    `itens_por_pagina` INTEGER NOT NULL DEFAULT 10,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `peca_aplicacao` ADD CONSTRAINT `peca_aplicacao_peca_id_fkey` FOREIGN KEY (`peca_id`) REFERENCES `peca`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimentacao_estoque` ADD CONSTRAINT `movimentacao_estoque_peca_id_fkey` FOREIGN KEY (`peca_id`) REFERENCES `peca`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimentacao_estoque` ADD CONSTRAINT `movimentacao_estoque_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimentacao_estoque` ADD CONSTRAINT `movimentacao_estoque_os_id_fkey` FOREIGN KEY (`os_id`) REFERENCES `ordem_servico`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ordem_servico` ADD CONSTRAINT `ordem_servico_onibus_id_fkey` FOREIGN KEY (`onibus_id`) REFERENCES `onibus`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ordem_servico` ADD CONSTRAINT `ordem_servico_autor_abertura_id_fkey` FOREIGN KEY (`autor_abertura_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `os_peca` ADD CONSTRAINT `os_peca_os_id_fkey` FOREIGN KEY (`os_id`) REFERENCES `ordem_servico`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `os_peca` ADD CONSTRAINT `os_peca_peca_id_fkey` FOREIGN KEY (`peca_id`) REFERENCES `peca`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `observacao` ADD CONSTRAINT `observacao_os_id_fkey` FOREIGN KEY (`os_id`) REFERENCES `ordem_servico`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `observacao` ADD CONSTRAINT `observacao_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historico_os` ADD CONSTRAINT `historico_os_os_id_fkey` FOREIGN KEY (`os_id`) REFERENCES `ordem_servico`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historico_os` ADD CONSTRAINT `historico_os_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
