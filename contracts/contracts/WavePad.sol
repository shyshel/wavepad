// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract WavePad {
  struct Sale { address creator; string name; uint256 hardCap; uint256 raised; uint256 endsAt; bool finalized; }
  Sale[] public sales;
  mapping(uint256 => mapping(address => uint256)) public contributions;
  event SaleCreated(uint256 indexed id, string name, uint256 cap);
  event Contributed(uint256 indexed id, address contributor, uint256 amount);
  event Finalized(uint256 indexed id, uint256 raised);
  function createSale(string calldata name, uint256 hardCap, uint256 duration) external returns (uint256) {
    require(hardCap > 0 && duration > 0);
    uint256 id = sales.length;
    sales.push(Sale(msg.sender, name, hardCap, 0, block.timestamp + duration, false));
    emit SaleCreated(id, name, hardCap); return id;
  }
  function contribute(uint256 id) external payable {
    Sale storage s = sales[id];
    require(!s.finalized && block.timestamp < s.endsAt && s.raised + msg.value <= s.hardCap, "invalid");
    contributions[id][msg.sender] += msg.value; s.raised += msg.value; emit Contributed(id, msg.sender, msg.value);
  }
  function finalize(uint256 id) external {
    Sale storage s = sales[id];
    require(!s.finalized && (msg.sender == s.creator || block.timestamp >= s.endsAt));
    s.finalized = true; payable(s.creator).transfer(s.raised); emit Finalized(id, s.raised);
  }
  function totalSales() external view returns (uint256) { return sales.length; }
  function getContribution(uint256 id, address user) external view returns (uint256) { return contributions[id][user]; }
}