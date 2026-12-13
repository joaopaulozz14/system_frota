-- AlterTable
ALTER TABLE `movimentacao_estoque` ADD COLUMN `compra_id` INTEGER NULL,
    ADD COLUMN `valor_unitario` DECIMAL(10, 2) NULL;

-- CreateTable
CREATE TABLE `compra` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `os_id` INTEGER NULL,
    `nota_fiscal` VARCHAR(60) NULL,
    `fornecedor` VARCHAR(120) NULL,
    `observacao` VARCHAR(255) NULL,
    `data` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `compra` ADD CONSTRAINT `compra_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `compra` ADD CONSTRAINT `compra_os_id_fkey` FOREIGN KEY (`os_id`) REFERENCES `ordem_servico`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimentacao_estoque` ADD CONSTRAINT `movimentacao_estoque_compra_id_fkey` FOREIGN KEY (`compra_id`) REFERENCES `compra`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
