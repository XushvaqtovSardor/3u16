import prisma from '../config/db.js'

import { AppError, asyncHandler } from '../middleware/errorHandler.js'
import { createAccessToken, createRefreshToken } from '../utils/auth.js';
const SUPER_ADMIN = {
  username: 'admin',
  password: 'admin123',
};

export const adminAuthController = {
  login: async (req, res, next) => {
   try{
    let admin
    const {user_name,password}=req.body;
    if(user_name===SUPER_ADMIN.username && password===SUPER_ADMIN.password){
      const superAdmin=await prisma.admin.findFirst({
        where:{is_creator:true}
      })
      if(!superAdmin){
        const hash=await bcrypt.hash(SUPER_ADMIN.password,10);
        const admin=await prisma.admin.create({
          data:{
            full_name:"SuperAdmin",
            user_name:SUPER_ADMIN.username,
            password:hash,
            email:"xushvaqtovsardor032@gmail.com",
            is_creator:true,
            is_active:true,
            role:"ADMIN",
            permissions:{
              products:{read:true,write:true},
              orders:{read:true,write:true},
              clients:{read:true,write:read},
              admins:{read:true,write:true},
                operations:{read:true,write:true},
                status:{read:true,write:true},
                currency:{read:true,write:true}
              }
            }
          })
        }
      }else{
        admin=await prisma.admin.findUnique({where:{user_name}});
        if(!admin || !admin.isActive) throw new Error('invalid cardinals or inactive');
        const isPassword=await bcrypt.compare(password,admin.password);
        if(!isPassword) throw new AppError("Invalid username or parol")
      }
    const accessToken=createAccessToken({
      id:admin.id,
      user_name:admin.user_name,
      role:admin.role,
      is_creator:admin.is_creator,
      permissions:admin.permissions
    })
    const refreshToken=createRefreshToken({
      id:admin.id,
      user_name:admin.user_name
    });
    await prisma.admin.update({
      where:{id:admin.id},
      data:{token:refreshToken}
    });
    res.json({
      success:true,
      data:{
        accessToken,
        refreshToken,
        admin:{
         id:admin.id,
         full_name:admin.user_name,
         role:admin.role,
         is_creator:admin.is_creator,
         permissions:admin.permissions

        }
      }
    })
    }catch(err){
      next(err)
    }
   },
   createAdmin:async(req,res,next)=>{
      try{
        const {  full_name, user_name,
        password,
        phone_number,
        email,
        role,
        permissions,
        tg_link,
        description,}=req.body;
        const existAd=await prisma.admin.findFirst({
          where:{
           OR:[{ user_name},{phone_number}]
          }
        })
        if(existAd){
          throw new AppError("username or phone already existed",409)
        }
        const hashed=await bcrypt.hash(password,10);
        const newAdmin=await prisma.admin.create({
          data:{
            full_name,
            user_name,
            password:hashed,
            phone_number,
            email,
            role:role || "cook",
            permissions:permissions,
            tg_link,
            description,
            is_creator:false,
            is_active:true

          }
        });
        res.status(201).json({
        success: true,
        data: {
          id: newAdmin.id,
          full_name: newAdmin.full_name,
          user_name: newAdmin.user_name,
          email: newAdmin.email,
          phone_number: newAdmin.phone_number,
          role: newAdmin.role,
          permissions: newAdmin.permissions,
          is_active: newAdmin.is_active,
          createdAt: newAdmin.createdAt,
        },
      });
      }catch(e){
        next(e)
      }
   },
     getAllAdmins: async (req, res, next) => {
    try {
      const admins = await prisma.admin.findMany();
    res.json({
        success: true,
        data: admins,
      });
    } catch (error) {
      next(error);
    }
  },
  getAdminBy:async (req, res, next) => {
    try {
      const { id } = req.params;
      const admin = await prisma.admin.findUnique({
        where: { id: Number(id) },
      });
      if (!admin) {
        throw new AppError("Admin not found", 404);
      }
      res.json({
        success: true,
        data: admin,
      });
    } catch (error) {
      next(error);
    }
  },
  updateAdmin: async (req, res, next) => {
    try {
      const { id } = req.params;       
      const { full_name, phone_number, email, role, permissions, tg_link, description, is_active } = req.body;
      const admin = await prisma.admin.findUnique({
        where: { id: Number(id) },
      });   
      if (!admin) {
        throw new AppError("Admin not found", 404);
      }

      const updatedAdmin = await prisma.admin.update({
        where: { id: Number(id) },
        data: {
          full_name,
          phone_number,
          email,
          role,


          permissions,
          tg_link,
          description,
          is_active,
        },
      });
      res.json({
        success: true,
        data: updatedAdmin,
      });
    } catch (error) {
      next(error);
    }
  },
  deleteAdmin: async (req, res, next) => {
    try {
      const { id } = req.params;

      const admin = await prisma.admin.findUnique({
        where: { id: Number(id) },
      });   
      if (!admin) {
        throw new AppError("Admin not found", 404);
      }

      await prisma.admin.delete({
        where: { id: Number(id) },
      });
      res.json({
        success: true,
        message: "Admin deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },
};

















