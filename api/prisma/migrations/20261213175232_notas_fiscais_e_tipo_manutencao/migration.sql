/*
  Warnings:

  - You are about to drop the column `nota_fiscal` on the `compra` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `compra` DROP COLUMN `nota_fiscal`,
    ADD COLUMN `nota_fiscal_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `ordem_servico` ADD COLUMN `tipo_manutencao` ENUM('PREVENTIVA', 'PREDITIVA', 'CORRETIVA') NOT NULL DEFAULT 'CORRETIVA',
    ADD COLUMN `troca_oleo` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `nota_fiscal` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `numero` VARCHAR(20) NOT NULL,
    `serie` VARCHAR(5) NULL,
    `chave_acesso` CHAR(44) NULL,
    `fornecedor` VARCHAR(120) NOT NULL,
    `cnpj_fornecedor` VARCHAR(14) NULL,
    `data_emissao` DATE NOT NULL,
    `valor_total` DECIMAL(12, 2) NOT NULL,
    `observacao` VARCHAR(255) NULL,
    `usuario_id` INTEGER NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `nota_fiscal_chave_acesso_key`(`chave_acesso`),
    INDEX `nota_fiscal_fornecedor_idx`(`fornecedor`),
    INDEX `nota_fiscal_data_emissao_idx`(`data_emissao`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `nota_fiscal` ADD CONSTRAINT `nota_fiscal_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `compra` ADD CONSTRAINT `compra_nota_fiscal_id_fkey` FOREIGN KEY (`nota_fiscal_id`) REFERENCES `nota_fiscal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
