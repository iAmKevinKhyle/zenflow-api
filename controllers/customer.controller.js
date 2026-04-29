import User from "../models/user.model.js";

// @desc    Get customer profile & address book
// @route   GET /api/customer/profile
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update personal info
// @route   PATCH /api/customer/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phoneNumber } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { firstName, lastName, phoneNumber },
      { returnDocument: 'after', runValidators: true }
    );

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Add new address
// @route   POST /api/customer/addresses
export const addAddress = async (req, res, next) => {
  try {
    const { label, address, coordinates } = req.body;

    const user = await User.findById(req.user._id);
    
    // If it's the first address, make it default
    const isDefault = user.addresses.length === 0;

    user.addresses.push({ label, address, coordinates, isDefault });
    await user.save();

    res.status(201).json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove an address
// @route   DELETE /api/customer/addresses/:addressId
export const removeAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.params.addressId);
    await user.save();
    
    res.status(200).json({ success: true, message: "Address removed", data: user.addresses });
  } catch (error) {
    next(error);
  }
};

// @desc    Set an address as default
// @route   PATCH /api/customer/addresses/:addressId/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Check if the address exists in their list
    const addressExists = user.addresses.id(req.params.addressId);
    if (!addressExists) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    // Loop through and update logic
    user.addresses.forEach(addr => {
      if (addr._id.toString() === req.params.addressId) {
        addr.isDefault = true;
      } else {
        addr.isDefault = false;
      }
    });

    await user.save();

    res.status(200).json({ 
      success: true, 
      message: "Default address updated", 
      data: user.addresses 
    });
  } catch (error) {
    next(error);
  }
};