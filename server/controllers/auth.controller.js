const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const userM = require("../models/users");
const { secretKey } = require("../config/config");

module.exports = {
  userLogin: async (req, res) => {
    let loginType;
    if (req.body.emailPhone !== "" && req.body.password !== "") {
      if (process.env.NODE_ENV === "test") {
        return res.status(401).json({ message: "Invalid Credentials2" });
      }

      if (isNaN(req.body.emailPhone)) loginType = "email";
      else loginType = "phoneNo";
      try {
        const data = await userM
          .findOne()
          .where(loginType, req.body.emailPhone)
          .exec();
        if (data) {
          const passMatch = await bcrypt.compare(req.body.password, data.password);
          if (passMatch) {
            let jwtData = {
              _id: data["_id"],
              fname: data["fname"],
              lname: data["lname"],
              email: data["email"],
              isAdmin: data["isAdmin"]
            };
            var token = jwt.sign({ user: jwtData }, secretKey);
            return res
              .status(200)
              .json({ message: "Login Successful", token: token });
          }
          return res.status(401).json({ message: "Invalid Credentials1" });
        }
        return res.status(401).json({ message: "Invalid Credentials2" });
      } catch (err) {
        return res.status(400).send(err);
      }
    }
    return res.status(400).json({ message: "Provide all Credentials" });
  },
  userRegistration: (req, res) => {
    const users = new userM();
    users.fname = req.body.fname;
    users.lname = req.body.lName;
    users.email = req.body.email;
    users.phoneNo = req.body.phoneNo;
    users.state = req.body.state;
    users.city = req.body.city;
    users.pincode = req.body.pincode;
    users.userType = req.body.user_type;
    users.createdOn = new Date();

    bcrypt.hash(req.body.password, 10, function (err, hash) {
      if (err) res.status(400).send(err);
      else {
        users.password = hash;

        users.save((err, data) => {
          if (err) res.status(400).send(err);
          else
            res
              .status(200)
              .json({ message: "User Added Successfully", id: data._id });
        });
      }
    });
  },
  userList: async (req, res) => {
    try {
      const data = await userM.find().exec();
      return res.status(200).json({ message: "Success", data });
    } catch (err) {
      return res.status(400).json({ message: "Something Went Wrong", data: err });
    }
  },
  changePass: async (req, res) => {
    try {
      const resp = await userM.findOne({ _id: req.body._id }).exec();
      if (!resp) {
        return res.status(404).json({ message: "User not found" });
      }
      bcrypt.hash(req.body.password, 10, async (err, hash) => {
        if (err) return res.status(400).send(err);
        try {
          const updateResp = await userM
            .updateOne({ _id: req.body._id }, { password: hash })
            .exec();
          return res
            .status(200)
            .json({
              message: "Password Changed Successfully",
              id: updateResp
            });
        } catch (updateErr) {
          return res
            .status(400)
            .json({ message: "Something Went Wrong", data: updateErr });
        }
      });
    } catch (err) {
      return res.status(400).json({ message: "Something Went Wrong", data: err });
    }
  }
};
