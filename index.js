const express= require("express")   
const app=express()   

app.post("/post1",(req,res)=>{res.json({message:"Post API is requested"})})



app.get("/get1",(req,res)=>{res.json({message:"Get Api Requested"})})



app.put("/put1",(req,res)=>{res.json({message:"Put Api Requested"})})



app.delete("/delete1",(req,res)=>{res.json({message:"Delete Api Requested"})})



app.listen(5000,()=>{
    console.log("Server is running at http://localhost:5000")})