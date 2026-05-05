const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MultiManager", function () {
    let contract;
    let manager1, manager2, manager3, nonManager;

    beforeEach(async function () {
        [manager1, manager2, manager3, nonManager] = await ethers.getSigners();

        const Factory = await ethers.getContractFactory("MultiManager");
        contract = await Factory.deploy([
            manager1.address,
            manager2.address,
            manager3.address,
        ]);
    });

    describe("Deployment", function () {
        it("3명의 manager가 올바르게 등록된다", async function () {
            expect(await contract.getManagerCount()).to.equal(3);
            expect(await contract.isManager(manager1.address)).to.be.true;
            expect(await contract.isManager(manager2.address)).to.be.true;
            expect(await contract.isManager(manager3.address)).to.be.true;
        });

        it("manager가 아닌 주소는 isManager가 false다", async function () {
            expect(await contract.isManager(nonManager.address)).to.be.false;
        });

        it("초기 rewardPerBlock은 0이다", async function () {
            expect(await contract.rewardPerBlock()).to.equal(0);
        });
    });

    describe("confirm()", function () {
        it("manager가 아닌 주소가 confirm하면 'You are not a manager' 에러 발생", async function () {
            await expect(
                contract.connect(nonManager).confirm()
            ).to.be.revertedWith("You are not a manager");
        });

        it("manager가 confirm하면 confirmCount가 증가한다", async function () {
            await contract.connect(manager1).confirm();
            expect(await contract.confirmCount()).to.equal(1);
        });

        it("이미 confirm한 manager가 재시도하면 에러 발생", async function () {
            await contract.connect(manager1).confirm();
            await expect(
                contract.connect(manager1).confirm()
            ).to.be.revertedWith("Already confirmed");
        });
    });

    describe("setRewardPerBlock()", function () {
        it("아무도 confirm하지 않으면 'Not all confirmed yet' 에러 발생", async function () {
            await expect(
                contract.connect(manager1).setRewardPerBlock(100)
            ).to.be.revertedWith("Not all confirmed yet");
        });

        it("일부 manager만 confirm하면 'Not all confirmed yet' 에러 발생", async function () {
            await contract.connect(manager1).confirm();
            await contract.connect(manager2).confirm();

            await expect(
                contract.connect(manager1).setRewardPerBlock(100)
            ).to.be.revertedWith("Not all confirmed yet");
        });

        it("모든 manager가 confirm하면 rewardPerBlock이 성공적으로 설정된다", async function () {
            await contract.connect(manager1).confirm();
            await contract.connect(manager2).confirm();
            await contract.connect(manager3).confirm();

            await contract.connect(manager1).setRewardPerBlock(500);

            expect(await contract.rewardPerBlock()).to.equal(500);
        });

        it("setRewardPerBlock 실행 후 confirmations가 초기화된다", async function () {
            await contract.connect(manager1).confirm();
            await contract.connect(manager2).confirm();
            await contract.connect(manager3).confirm();

            await contract.connect(manager1).setRewardPerBlock(500);

            expect(await contract.confirmCount()).to.equal(0);
            expect(await contract.hasConfirmed(manager1.address)).to.be.false;
            expect(await contract.hasConfirmed(manager2.address)).to.be.false;
            expect(await contract.hasConfirmed(manager3.address)).to.be.false;
        });

        it("초기화 후 다시 모두 confirm하면 재설정 가능하다", async function () {
            await contract.connect(manager1).confirm();
            await contract.connect(manager2).confirm();
            await contract.connect(manager3).confirm();
            await contract.connect(manager1).setRewardPerBlock(100);

            await contract.connect(manager1).confirm();
            await contract.connect(manager2).confirm();
            await contract.connect(manager3).confirm();
            await contract.connect(manager1).setRewardPerBlock(999);

            expect(await contract.rewardPerBlock()).to.equal(999);
        });
    });

    describe("Constructor validation", function () {
        it("manager가 2명 이하면 배포 실패", async function () {
            const Factory = await ethers.getContractFactory("MultiManager");
            await expect(
                Factory.deploy([manager1.address, manager2.address])
            ).to.be.revertedWith("At least 3 managers required");
        });
    });
});