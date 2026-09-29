sudo cp nginx/nginx.conf /etc/nginx/sites-available/api.nextservicestation.co.uk
sudo ln -sf /etc/nginx/sites-available/api.nextservicestation.co.uk /etc/nginx/sites-enabled/api.nextservicestation.co.uk
sudo nginx -t
sudo systemctl restart nginx
