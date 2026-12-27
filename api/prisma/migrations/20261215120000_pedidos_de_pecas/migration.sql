-- CreateTable
CREATE TABLE `pedido_peca` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `os_id` INTEGER NOT NULL,
    `usuario_id` INTEGER NOT NULL,
    `descricao` VARCHAR(160) NOT NULL,
    `quantidade` INTEGER NOT NULL,
    `unidade` VARCHAR(10) NOT NULL DEFAULT 'un',
    `fornecedor` VARCHAR(120) NULL,
    `previsao_entrega` DATE NULL,
    `observacao` VARCHAR(255) NULL,
    `status` ENUM('PENDENTE', 'RECEBIDO', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
    `data_pedido` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `peca_id` INTEGER NULL,
    `compra_id` INTEGER NULL,
    `recebido_por_id` INTEGER NULL,
    `data_conclusao` DATETIME(3) NULL,

    INDEX `pedido_peca_status_idx`(`status`),
    INDEX `pedido_peca_os_id_idx`(`os_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `pedido_peca` ADD CONSTRAINT `pedido_peca_os_id_fkey` FOREIGN KEY (`os_id`) REFERENCES `ordem_servico`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_peca` ADD CONSTRAINT `pedido_peca_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_peca` ADD CONSTRAINT `pedido_peca_recebido_por_id_fkey` FOREIGN KEY (`recebido_por_id`) REFERENCES `usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_peca` ADD CONSTRAINT `pedido_peca_peca_id_fkey` FOREIGN KEY (`peca_id`) REFERENCES `peca`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_peca` ADD CONSTRAINT `pedido_peca_compra_id_fkey` FOREIGN KEY (`compra_id`) REFERENCES `compra`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

